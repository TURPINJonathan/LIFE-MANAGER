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

    public function testContractDayMinutes(): void
    {
        self::assertSame(420, $this->calculator->contractDayMinutes($this->job));
    }

    public function testCpCountsAsZeroWorkedButCreditsDay(): void
    {
        $entry = new TimeEntry($this->job, new \DateTimeImmutable('2026-11-10'));
        $entry->setDayKind(WorkDayKind::Cp);

        self::assertSame(0, $this->calculator->workedMinutes($entry));
        self::assertSame(420, $this->calculator->creditedWorkedMinutes($entry));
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
}
