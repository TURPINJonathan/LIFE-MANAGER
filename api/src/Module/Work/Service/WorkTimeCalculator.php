<?php

declare(strict_types=1);

namespace App\Module\Work\Service;

use App\Module\Work\Contract\Service\IGrossToNetEstimator;
use App\Module\Work\Domain\Entity\Job;
use App\Module\Work\Domain\Entity\TimeEntry;
use App\Module\Work\Domain\Entity\WorkPlanEntry;
use App\Module\Work\Domain\Enum\WorkDayKind;

final class WorkTimeCalculator
{
    public function __construct(private readonly IGrossToNetEstimator $netEstimator)
    {
    }

    /** Minutes d’une journée moyenne (contrat ÷ jours ouvrés du masque). Fallback sans semaine type. */
    public function contractDayMinutes(Job $job): int
    {
        $mask = $job->getWorkDaysMask();
        $days = 0;
        for ($bit = 0; $bit < 7; ++$bit) {
            if ($mask & (1 << $bit)) {
                ++$days;
            }
        }

        return (int) round(max(0, $job->getContractWeeklyMinutes()) / max(1, $days));
    }

    /**
     * Heures habituelles du jour (semaine type), comme en paie.
     * Sans semaine type → moyenne contrat / masque.
     */
    public function typicalDayMinutes(Job $job, \DateTimeImmutable $date): int
    {
        $template = $job->getWeekTemplate();
        if (null === $template) {
            return $this->contractDayMinutes($job);
        }

        $bit = $this->mondayBasedBit($date);
        $day = $template[$bit] ?? null;
        if (null === $day || !($day['enabled'] ?? false)) {
            return 0;
        }

        $pause = max(0, (int) ($day['pauseMinutes'] ?? 0));
        $gross = 0;
        foreach ($day['segments'] ?? [] as $segment) {
            if (!\is_array($segment) || !isset($segment['start'], $segment['end'])
                || !\is_string($segment['start']) || !\is_string($segment['end'])) {
                continue;
            }
            $start = \DateTimeImmutable::createFromFormat('H:i', $segment['start']);
            $end = \DateTimeImmutable::createFromFormat('H:i', $segment['end']);
            if (false === $start || false === $end) {
                continue;
            }
            $gross += $this->segmentMinutes($start, $end);
        }

        return max(0, $gross - $pause);
    }

    /** Ligne PDF fusionnée : journée entière CP / récup / férié (sans créneaux). */
    public function isClockAbsence(WorkDayKind $kind, int $segmentCount): bool
    {
        if ($segmentCount > 0) {
            return false;
        }
        if ($kind->isSpecialDayRow()) {
            return true;
        }

        return WorkDayKind::Ferie === $kind;
    }

    public function segmentMinutes(\DateTimeImmutable $start, \DateTimeImmutable $end): int
    {
        $startMin = ((int) $start->format('H')) * 60 + (int) $start->format('i');
        $endMin = ((int) $end->format('H')) * 60 + (int) $end->format('i');
        if (0 === $endMin && $startMin > 0) {
            $endMin = 24 * 60; // minuit = fin de journée
        }

        return max(0, $endMin - $startMin);
    }

    /**
     * @param iterable<\App\Module\Work\Domain\Entity\TimeSegment|\App\Module\Work\Domain\Entity\WorkPlanSegment> $segments
     */
    public function minutesFromSegments(iterable $segments, int $pauseMinutes, ?int $override = null): int
    {
        if (null !== $override) {
            return max(0, $override);
        }

        $gross = 0;
        foreach ($segments as $segment) {
            if (WorkDayKind::Worked !== $segment->getKind()) {
                continue;
            }
            $gross += $this->segmentMinutes($segment->getStartTime(), $segment->getEndTime());
        }

        return max(0, $gross - $pauseMinutes);
    }

    /**
     * @param iterable<\App\Module\Work\Domain\Entity\TimeSegment|\App\Module\Work\Domain\Entity\WorkPlanSegment> $segments
     */
    public function hasAbsenceSegments(iterable $segments): bool
    {
        foreach ($segments as $segment) {
            if ($segment->getKind()->isAbsence()) {
                return true;
            }
        }

        return false;
    }

    /** Kind affiché (badge) : journée entière, sinon premier créneau d’absence. */
    public function displayDayKind(TimeEntry|WorkPlanEntry $entry): WorkDayKind
    {
        $kind = $entry->getDayKind();
        if (WorkDayKind::Worked !== $kind) {
            return $kind;
        }
        foreach ($entry->getSegments() as $segment) {
            if ($segment->getKind()->isAbsence()) {
                return $segment->getKind();
            }
        }

        return WorkDayKind::Worked;
    }

    public function workedMinutes(TimeEntry $entry): int
    {
        $kind = $entry->getDayKind();
        $segmentCount = $entry->getSegments()->count();

        if (WorkDayKind::Cp === $kind && 0 === $segmentCount) {
            return 0;
        }
        if (WorkDayKind::Recup === $kind && 0 === $segmentCount) {
            return max(0, $entry->getWorkedMinutesOverride() ?? 0);
        }
        if (WorkDayKind::Ferie === $kind && 0 === $segmentCount) {
            return 0;
        }

        return $this->minutesFromSegments(
            $entry->getSegments(),
            $entry->getPauseMinutes(),
            0 === $segmentCount ? $entry->getWorkedMinutesOverride() : null,
        );
    }

    public function plannedMinutes(WorkPlanEntry $entry): int
    {
        $kind = $entry->getDayKind();
        $segmentCount = $entry->getSegments()->count();

        if (WorkDayKind::Cp === $kind && 0 === $segmentCount) {
            return 0;
        }
        if (WorkDayKind::Recup === $kind && 0 === $segmentCount) {
            return max(0, $entry->getPlannedMinutesOverride() ?? 0);
        }
        if (WorkDayKind::Ferie === $kind && 0 === $segmentCount) {
            return 0;
        }

        return $this->minutesFromSegments($entry->getSegments(), $entry->getPauseMinutes());
    }

    /**
     * Règle B : absence (journée entière ou créneau non travaillé)
     * → crédit = max(pointeuse, journée type).
     * Exception : récup journée entière avec durée override → crédit = override.
     */
    public function creditedWorkedMinutes(TimeEntry $entry): int
    {
        $worked = $this->workedMinutes($entry);
        $segmentCount = $entry->getSegments()->count();

        if (
            WorkDayKind::Recup === $entry->getDayKind()
            && 0 === $segmentCount
            && null !== $entry->getWorkedMinutesOverride()
            && $entry->getWorkedMinutesOverride() > 0
        ) {
            return $worked;
        }

        if ($this->entryHasAbsenceCredit($entry->getDayKind(), $segmentCount, $entry->getSegments())) {
            return max($worked, $this->typicalDayMinutes($entry->getJob(), $entry->getWorkDate()));
        }

        return $worked;
    }

    public function creditedPlannedMinutes(WorkPlanEntry $entry): int
    {
        $planned = $this->plannedMinutes($entry);
        $segmentCount = $entry->getSegments()->count();

        if (
            WorkDayKind::Recup === $entry->getDayKind()
            && 0 === $segmentCount
            && null !== $entry->getPlannedMinutesOverride()
            && $entry->getPlannedMinutesOverride() > 0
        ) {
            return $planned;
        }

        if ($this->entryHasAbsenceCredit($entry->getDayKind(), $segmentCount, $entry->getSegments())) {
            return max($planned, $this->typicalDayMinutes($entry->getJob(), $entry->getWorkDate()));
        }

        return $planned;
    }

    /**
     * @param iterable<\App\Module\Work\Domain\Entity\TimeSegment|\App\Module\Work\Domain\Entity\WorkPlanSegment> $segments
     */
    private function entryHasAbsenceCredit(WorkDayKind $dayKind, int $segmentCount, iterable $segments): bool
    {
        if ($this->isClockAbsence($dayKind, $segmentCount)) {
            return true;
        }

        return $this->hasAbsenceSegments($segments);
    }

    /**
     * @param list<TimeEntry> $entries
     *
     * @return array{
     *   workedMinutes: int,
     *   creditedMinutes: int,
     *   contractWeeklyMinutes: int,
     *   regularMinutes: int,
     *   overtimeMinutes: int,
     *   overtime1Minutes: int,
     *   overtime2Minutes: int,
     *   estimatedGrossCents: int,
     *   estimatedNetBeforeTaxCents: int,
     *   estimatedPasCents: int,
     *   estimatedFixedDeductionsCents: int,
     *   estimatedNetPayableCents: int,
     *   employeeContributionRateBps: int,
     *   pasRateBps: int
     * }
     */
    public function summarize(Job $job, array $entries, ?int $periodDays = null): array
    {
        $clock = 0;
        $credited = 0;
        foreach ($entries as $entry) {
            $clock += $this->workedMinutes($entry);
            $credited += $this->creditedWorkedMinutes($entry);
        }

        $summary = $this->summarizeTotalMinutes($job, $clock, $credited, max(0, $job->getContractWeeklyMinutes()), $periodDays);
        $summary['contractWeeklyMinutes'] = max(0, $job->getContractWeeklyMinutes());
        unset($summary['contractMinutes']);

        return $summary;
    }

    /**
     * Same as summarize but with an explicit contract budget for the period (e.g. month ≈ weeks * weekly).
     *
     * @param list<TimeEntry> $entries
     *
     * @return array<string, int>
     */
    public function summarizeWithContractBudget(
        Job $job,
        array $entries,
        int $contractBudgetMinutes,
        ?int $periodDays = null,
    ): array {
        $clock = 0;
        $credited = 0;
        foreach ($entries as $entry) {
            $clock += $this->workedMinutes($entry);
            $credited += $this->creditedWorkedMinutes($entry);
        }

        return $this->summarizeTotalMinutes($job, $clock, $credited, $contractBudgetMinutes, $periodDays);
    }

    /**
     * @param list<WorkPlanEntry> $entries
     *
     * @return array<string, int>
     */
    public function summarizePlanWithContractBudget(
        Job $job,
        array $entries,
        int $contractBudgetMinutes,
        ?int $periodDays = null,
    ): array {
        $clock = 0;
        $credited = 0;
        foreach ($entries as $entry) {
            $clock += $this->plannedMinutes($entry);
            $credited += $this->creditedPlannedMinutes($entry);
        }

        return $this->summarizeTotalMinutes($job, $clock, $credited, $contractBudgetMinutes, $periodDays);
    }

    /**
     * Estimation / HS / sous-heures basées sur les minutes créditées ; workedMinutes = pointeuse.
     *
     * @return array<string, int>
     */
    public function summarizeTotalMinutes(
        Job $job,
        int $clockMinutes,
        int $creditedMinutes,
        int $contractBudgetMinutes,
        ?int $periodDays = null,
    ): array {
        $contract = max(0, $contractBudgetMinutes);
        $clock = max(0, $clockMinutes);
        $credited = max(0, $creditedMinutes);
        $overtime = max(0, $credited - $contract);
        $regular = $credited - $overtime;

        $weeklyContract = max(0, $job->getContractWeeklyMinutes());
        $thresholdWeekly = $job->getOvertimeThresholdWeeklyMinutes();
        $ot1 = $overtime;
        $ot2 = 0;
        if (null !== $thresholdWeekly && $thresholdWeekly > $weeklyContract && $weeklyContract > 0) {
            $extraBand = $thresholdWeekly - $weeklyContract;
            $ratio = $contract / $weeklyContract;
            $periodThreshold = (int) round($weeklyContract * $ratio) + (int) round($extraBand * $ratio);
            if ($credited > $periodThreshold) {
                $ot1 = max(0, $periodThreshold - $contract);
                $ot2 = max(0, $credited - $periodThreshold);
            }
        }

        $hourly = max(0, $job->getGrossHourlyRateCents());
        $rate1 = max(0, $job->getOvertimeRateBps());
        $rate2 = $job->getOvertimeRate2Bps() ?? $rate1;

        $gross = (int) round($regular * $hourly / 60)
            + (int) round($ot1 * $hourly * $rate1 / 60 / 10000)
            + (int) round($ot2 * $hourly * $rate2 / 60 / 10000);

        $fixed = $this->proratedFixedDeductions($job, $periodDays);
        $net = $this->netEstimator->estimateFromGross($job, $gross, $fixed);

        return [
            'workedMinutes'                 => $clock,
            'creditedMinutes'               => $credited,
            'contractMinutes'               => $contract,
            'regularMinutes'                => $regular,
            'overtimeMinutes'               => $overtime,
            'overtime1Minutes'              => $ot1,
            'overtime2Minutes'              => $ot2,
            'estimatedGrossCents'           => $net['estimatedGrossCents'],
            'estimatedNetBeforeTaxCents'    => $net['estimatedNetBeforeTaxCents'],
            'estimatedPasCents'             => $net['estimatedPasCents'],
            'estimatedFixedDeductionsCents' => $net['estimatedFixedDeductionsCents'],
            'estimatedNetPayableCents'      => $net['estimatedNetPayableCents'],
            'employeeContributionRateBps'   => $net['employeeContributionRateBps'],
            'pasRateBps'                    => $net['pasRateBps'],
        ];
    }

    /**
     * Retenues mensuelles (mutuelle, prévoyance, autres) proratisées sur la période
     * (base 30 jours, plafonnée à un mois).
     */
    private function proratedFixedDeductions(Job $job, ?int $periodDays): int
    {
        $monthly = $job->getMonthlyFixedDeductionsCents();
        if ($monthly <= 0 || null === $periodDays || $periodDays <= 0) {
            return 0;
        }

        return (int) round($monthly * min(1.0, $periodDays / 30));
    }

    /**
     * @return array{0: \DateTimeImmutable, 1: \DateTimeImmutable}
     */
    public function monthBounds(string $yearMonth): array
    {
        if (1 !== preg_match('/^\d{4}-\d{2}$/', $yearMonth)) {
            throw new \InvalidArgumentException('yearMonth doit être YYYY-MM.');
        }
        $start = \DateTimeImmutable::createFromFormat('Y-m-d', $yearMonth.'-01');
        if (false === $start) {
            throw new \InvalidArgumentException('yearMonth invalide.');
        }
        $start = $start->setTime(0, 0);
        $end = $start->modify('last day of this month');

        return [$start, $end];
    }

    /** Index 0 = lundi … 6 = dimanche (aligné sur workDaysMask / weekTemplate). */
    public function mondayBasedBit(\DateTimeImmutable $date): int
    {
        $dow = (int) $date->format('w'); // 0=dim

        return 0 === $dow ? 6 : $dow - 1;
    }

    public function isWorkDay(Job $job, \DateTimeImmutable $date): bool
    {
        $bit = $this->mondayBasedBit($date);

        return (bool) ($job->getWorkDaysMask() & (1 << $bit));
    }

    /**
     * @return array{0: \DateTimeImmutable, 1: \DateTimeImmutable}
     */
    public function weekBounds(\DateTimeImmutable $date, int $weekStartsOn): array
    {
        $weekStartsOn = max(0, min(6, $weekStartsOn));
        $dow = (int) $date->format('w'); // 0=dim … 6=sam
        $delta = ($dow - $weekStartsOn + 7) % 7;
        $start = $date->modify(\sprintf('-%d days', $delta))->setTime(0, 0);
        $end = $start->modify('+6 days');

        return [$start, $end];
    }
}
