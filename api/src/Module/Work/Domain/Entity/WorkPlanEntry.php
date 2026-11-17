<?php

declare(strict_types=1);

namespace App\Module\Work\Domain\Entity;

use App\Module\Work\Domain\Enum\WorkDayKind;
use App\Module\Work\Repository\WorkPlanEntryRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Types\UuidType;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: WorkPlanEntryRepository::class)]
#[ORM\Table(name: 'work_plan_entry')]
#[ORM\UniqueConstraint(name: 'uniq_work_plan_entry_job_date', columns: ['job_id', 'work_date'])]
#[ORM\Index(name: 'idx_work_plan_entry_job', columns: ['job_id'])]
class WorkPlanEntry
{
    #[ORM\Id]
    #[ORM\Column(type: UuidType::NAME, unique: true)]
    private Uuid $id;

    #[ORM\ManyToOne(targetEntity: Job::class)]
    #[ORM\JoinColumn(name: 'job_id', referencedColumnName: 'id', nullable: false, onDelete: 'CASCADE')]
    private Job $job;

    #[ORM\Column(type: Types::DATE_IMMUTABLE)]
    private \DateTimeImmutable $workDate;

    #[ORM\Column(length: 16, enumType: WorkDayKind::class)]
    private WorkDayKind $dayKind = WorkDayKind::Worked;

    #[ORM\Column(type: Types::INTEGER)]
    private int $pauseMinutes = 0;

    /** Durée optionnelle (ex. récup), en minutes. */
    #[ORM\Column(type: Types::INTEGER, nullable: true)]
    private ?int $plannedMinutesOverride = null;

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $notes = null;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $createdAt;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $updatedAt;

    /** @var Collection<int, WorkPlanSegment> */
    #[ORM\OneToMany(targetEntity: WorkPlanSegment::class, mappedBy: 'planEntry', cascade: ['persist', 'remove'], orphanRemoval: true)]
    #[ORM\OrderBy(['position' => 'ASC'])]
    private Collection $segments;

    public function __construct(Job $job, \DateTimeImmutable $workDate)
    {
        $this->id = Uuid::v7();
        $this->job = $job;
        $this->workDate = $workDate;
        $this->createdAt = new \DateTimeImmutable();
        $this->updatedAt = $this->createdAt;
        $this->segments = new ArrayCollection();
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getJob(): Job
    {
        return $this->job;
    }

    public function getWorkDate(): \DateTimeImmutable
    {
        return $this->workDate;
    }

    public function setWorkDate(\DateTimeImmutable $workDate): void
    {
        $this->workDate = $workDate;
        $this->touch();
    }

    public function getDayKind(): WorkDayKind
    {
        return $this->dayKind;
    }

    public function setDayKind(WorkDayKind $dayKind): void
    {
        $this->dayKind = $dayKind;
        $this->touch();
    }

    public function getPauseMinutes(): int
    {
        return $this->pauseMinutes;
    }

    public function setPauseMinutes(int $pauseMinutes): void
    {
        $this->pauseMinutes = max(0, $pauseMinutes);
        $this->touch();
    }

    public function getPlannedMinutesOverride(): ?int
    {
        return $this->plannedMinutesOverride;
    }

    public function setPlannedMinutesOverride(?int $plannedMinutesOverride): void
    {
        $this->plannedMinutesOverride = null === $plannedMinutesOverride
            ? null
            : max(0, $plannedMinutesOverride);
        $this->touch();
    }

    public function getNotes(): ?string
    {
        return $this->notes;
    }

    public function setNotes(?string $notes): void
    {
        $this->notes = null !== $notes && '' !== trim($notes) ? trim($notes) : null;
        $this->touch();
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function getUpdatedAt(): \DateTimeImmutable
    {
        return $this->updatedAt;
    }

    /**
     * @return Collection<int, WorkPlanSegment>
     */
    public function getSegments(): Collection
    {
        return $this->segments;
    }

    public function clearSegments(): void
    {
        $this->segments->clear();
        $this->touch();
    }

    public function addSegment(WorkPlanSegment $segment): void
    {
        if (!$this->segments->contains($segment)) {
            $this->segments->add($segment);
        }
        $this->touch();
    }

    private function touch(): void
    {
        $this->updatedAt = new \DateTimeImmutable();
    }
}
