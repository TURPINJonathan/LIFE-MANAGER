<?php

declare(strict_types=1);

namespace App\Tests\Unit\Module\Work\Service;

use App\Module\Security\Domain\Entity\User;
use App\Module\Security\Domain\Enum\UserRole;
use App\Module\Work\Contract\Service\IGrossToNetEstimator;
use App\Module\Work\Domain\Entity\Job;
use App\Module\Work\Domain\Entity\TimeEntry;
use App\Module\Work\Domain\Entity\TimeSegment;
use App\Module\Work\Domain\Entity\Worker;
use App\Module\Work\Domain\Enum\WorkDayKind;
use App\Module\Work\Service\WorkTimeCalculator;
use PHPUnit\Framework\TestCase;

final class WorkTimeCalculatorDayKindTest extends TestCase
{
    private WorkTimeCalculator $calculator;
    private Job $job;

    protected function setUp(): void
    {
        $net = $this->createMock(IGrossToNetEstimator::class);
        $net->method('estimateFromGross')->willReturnCallback(
            static fn (Job $job, int $gross, int $fixed): array => [
                'estimatedGrossCents'           => $gross,
                'estimatedNetBeforeTaxCents'    => $gross,
                'estimatedPasCents'             => 0,
                'estimatedFixedDeductionsCents' => $fixed,
                'estimatedNetPayableCents'      => max(0, $gross - $fixed),
                'employeeContributionRateBps'   => $job->getEmployeeContributionRateBps(),
                'pasRateBps'                    => $job->getPasRateBps(),
            ],
        );
        $this->calculator = new WorkTimeCalculator($net);

        $user = new User('worker@example.test', 'hash', 'Jean', 'Dupont', [UserRole::User]);
        $worker = new Worker($user, 'Jean', 'Dupont');
        $this->job = new Job(
            $worker,
            'Vendeur',
            'Boutique',
            new \DateTimeImmutable('2026-01-01'),
            1200,
        );
        $this->job->setContractWeeklyMinutes(2100); // 35h
        $this->job->setWorkDaysMask(31); // lun–ven → 7h / jour
    }

    /**
     * @return list<array{enabled: bool, segments: list<array{start: string, end: string}>, pauseMinutes: int}>
     */
    private function weekTemplateEightHourWeekdays(): array
    {
        $weekday = [
            'enabled'      => true,
            'segments'     => [
                ['start' => '08:00', 'end' => '12:00'],
                ['start' => '13:00', 'end' => '17:00'],
            ],
            'pauseMinutes' => 0,
        ];
        $saturday = [
            'enabled'      => true,
            'segments'     => [
                ['start' => '08:00', 'end' => '12:00'],
            ],
            'pauseMinutes' => 15,
        ];
        $sunday = ['enabled' => false, 'segments' => [], 'pauseMinutes' => 0];

        return [$weekday, $weekday, $weekday, $weekday, $weekday, $saturday, $sunday];
    }

    public function testContractDayMinutes(): void
    {
        self::assertSame(420, $this->calculator->contractDayMinutes($this->job));
    }

    public function testTypicalDayMinutesFallsBackWithoutTemplate(): void
    {
        // 2026-11-10 = mardi
        self::assertSame(420, $this->calculator->typicalDayMinutes($this->job, new \DateTimeImmutable('2026-11-10')));
    }

    public function testTypicalDayMinutesUsesWeekTemplate(): void
    {
        $this->job->setWeekTemplate($this->weekTemplateEightHourWeekdays());

        self::assertSame(480, $this->calculator->typicalDayMinutes($this->job, new \DateTimeImmutable('2026-11-10'))); // mar
        self::assertSame(225, $this->calculator->typicalDayMinutes($this->job, new \DateTimeImmutable('2026-11-14'))); // sam
        self::assertSame(0, $this->calculator->typicalDayMinutes($this->job, new \DateTimeImmutable('2026-11-15')));   // dim
    }

    public function testCpCountsAsZeroWorkedButCreditsDay(): void
    {
        $entry = new TimeEntry($this->job, new \DateTimeImmutable('2026-11-10'));
        $entry->setDayKind(WorkDayKind::Cp);

        self::assertSame(0, $this->calculator->workedMinutes($entry));
        self::assertSame(420, $this->calculator->creditedWorkedMinutes($entry));
    }

    public function testAbsenceKindsCreditTemplateDayMinutes(): void
    {
        $this->job->setWeekTemplate($this->weekTemplateEightHourWeekdays());

        foreach ([WorkDayKind::Cp, WorkDayKind::Recup, WorkDayKind::Ferie] as $kind) {
            $weekday = new TimeEntry($this->job, new \DateTimeImmutable('2026-11-11')); // mercredi
            $weekday->setDayKind($kind);
            self::assertSame(0, $this->calculator->workedMinutes($weekday), $kind->value);
            self::assertSame(480, $this->calculator->creditedWorkedMinutes($weekday), $kind->value);

            $saturday = new TimeEntry($this->job, new \DateTimeImmutable('2026-11-14'));
            $saturday->setDayKind($kind);
            self::assertSame(225, $this->calculator->creditedWorkedMinutes($saturday), $kind->value.' saturday');

            $sunday = new TimeEntry($this->job, new \DateTimeImmutable('2026-11-15'));
            $sunday->setDayKind($kind);
            self::assertSame(0, $this->calculator->creditedWorkedMinutes($sunday), $kind->value.' sunday');
        }
    }

    public function testRecupWithDurationCountsWorkedHours(): void
    {
        $entry = new TimeEntry($this->job, new \DateTimeImmutable('2026-11-12'));
        $entry->setDayKind(WorkDayKind::Recup);
        $entry->setWorkedMinutesOverride(210); // 3h30

        self::assertSame(210, $this->calculator->workedMinutes($entry));
        self::assertSame(210, $this->calculator->creditedWorkedMinutes($entry));
        self::assertTrue($this->calculator->isClockAbsence(WorkDayKind::Recup, 0));
    }

    public function testRecupWithoutDurationCreditsDay(): void
    {
        $entry = new TimeEntry($this->job, new \DateTimeImmutable('2026-11-12'));
        $entry->setDayKind(WorkDayKind::Recup);

        self::assertSame(0, $this->calculator->workedMinutes($entry));
        self::assertSame(420, $this->calculator->creditedWorkedMinutes($entry));
    }

    public function testFerieWithoutHoursCreditsDay(): void
    {
        $entry = new TimeEntry($this->job, new \DateTimeImmutable('2026-11-11'));
        $entry->setDayKind(WorkDayKind::Ferie);

        self::assertSame(0, $this->calculator->workedMinutes($entry));
        self::assertSame(420, $this->calculator->creditedWorkedMinutes($entry));
    }

    public function testFerieWithHoursUsesClock(): void
    {
        $entry = new TimeEntry($this->job, new \DateTimeImmutable('2026-11-11'));
        $entry->setDayKind(WorkDayKind::Ferie);
        $entry->addSegment(new TimeSegment(
            $entry,
            new \DateTimeImmutable('1970-01-01 09:00:00'),
            new \DateTimeImmutable('1970-01-01 12:00:00'),
            0,
        ));

        self::assertSame(180, $this->calculator->workedMinutes($entry));
        self::assertSame(180, $this->calculator->creditedWorkedMinutes($entry));
    }

    public function testSummarizeUsesCreditedForEstimates(): void
    {
        $worked = new TimeEntry($this->job, new \DateTimeImmutable('2026-11-10'));
        $worked->addSegment(new TimeSegment(
            $worked,
            new \DateTimeImmutable('1970-01-01 08:00:00'),
            new \DateTimeImmutable('1970-01-01 12:00:00'),
            0,
        ));
        $worked->addSegment(new TimeSegment(
            $worked,
            new \DateTimeImmutable('1970-01-01 13:00:00'),
            new \DateTimeImmutable('1970-01-01 17:00:00'),
            1,
        ));

        $cp = new TimeEntry($this->job, new \DateTimeImmutable('2026-11-11'));
        $cp->setDayKind(WorkDayKind::Cp);

        $summary = $this->calculator->summarizeWithContractBudget($this->job, [$worked, $cp], 2100, 7);

        self::assertSame(480, $summary['workedMinutes']);
        self::assertSame(900, $summary['creditedMinutes']);
        self::assertSame(0, $summary['overtimeMinutes']);
        self::assertGreaterThan(0, $summary['estimatedGrossCents']);
    }

    public function testMixedWorkAndCpCreditsUpToTypicalDay(): void
    {
        $entry = new TimeEntry($this->job, new \DateTimeImmutable('2026-11-10'));
        $entry->setDayKind(WorkDayKind::Worked);
        $entry->addSegment(new TimeSegment(
            $entry,
            new \DateTimeImmutable('1970-01-01 09:00:00'),
            new \DateTimeImmutable('1970-01-01 12:00:00'),
            0,
            WorkDayKind::Worked,
        ));
        $entry->addSegment(new TimeSegment(
            $entry,
            new \DateTimeImmutable('1970-01-01 14:00:00'),
            new \DateTimeImmutable('1970-01-01 17:00:00'),
            1,
            WorkDayKind::Cp,
        ));

        self::assertSame(180, $this->calculator->workedMinutes($entry));
        self::assertSame(420, $this->calculator->creditedWorkedMinutes($entry));
        self::assertSame(WorkDayKind::Cp, $this->calculator->displayDayKind($entry));
        self::assertFalse($this->calculator->isClockAbsence(WorkDayKind::Worked, 2));
    }

    public function testMixedWorkAboveTypicalKeepsClockCredit(): void
    {
        $entry = new TimeEntry($this->job, new \DateTimeImmutable('2026-11-10'));
        $entry->setDayKind(WorkDayKind::Worked);
        $entry->addSegment(new TimeSegment(
            $entry,
            new \DateTimeImmutable('1970-01-01 08:00:00'),
            new \DateTimeImmutable('1970-01-01 13:00:00'),
            0,
            WorkDayKind::Worked,
        ));
        $entry->addSegment(new TimeSegment(
            $entry,
            new \DateTimeImmutable('1970-01-01 14:00:00'),
            new \DateTimeImmutable('1970-01-01 18:00:00'),
            1,
            WorkDayKind::Worked,
        ));
        $entry->addSegment(new TimeSegment(
            $entry,
            new \DateTimeImmutable('1970-01-01 18:00:00'),
            new \DateTimeImmutable('1970-01-01 19:00:00'),
            2,
            WorkDayKind::Recup,
        ));
        // 5h + 4h = 9h worked, typical 7h → credit = 9h
        self::assertSame(540, $this->calculator->workedMinutes($entry));
        self::assertSame(540, $this->calculator->creditedWorkedMinutes($entry));
    }

    public function testPureWorkedSegmentsIgnoreAbsenceCredit(): void
    {
        $entry = new TimeEntry($this->job, new \DateTimeImmutable('2026-11-10'));
        $entry->addSegment(new TimeSegment(
            $entry,
            new \DateTimeImmutable('1970-01-01 09:00:00'),
            new \DateTimeImmutable('1970-01-01 12:00:00'),
            0,
            WorkDayKind::Worked,
        ));

        self::assertSame(180, $this->calculator->workedMinutes($entry));
        self::assertSame(180, $this->calculator->creditedWorkedMinutes($entry));
        self::assertSame(WorkDayKind::Worked, $this->calculator->displayDayKind($entry));
    }
}
