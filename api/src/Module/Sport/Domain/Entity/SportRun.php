<?php

declare(strict_types=1);

namespace App\Module\Sport\Domain\Entity;

use App\Module\Security\Domain\Entity\User;
use App\Module\Sport\Domain\Enum\RunType;
use App\Module\Sport\Repository\SportRunRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Types\UuidType;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: SportRunRepository::class)]
#[ORM\Table(name: 'sport_run')]
#[ORM\Index(name: 'idx_sport_run_owner_date', columns: ['owner_id', 'ran_on'])]
class SportRun
{
    #[ORM\Id]
    #[ORM\Column(type: UuidType::NAME, unique: true)]
    private Uuid $id;

    #[ORM\ManyToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(name: 'owner_id', referencedColumnName: 'id', nullable: false, onDelete: 'CASCADE')]
    private User $owner;

    #[ORM\Column(type: Types::DATE_IMMUTABLE)]
    private \DateTimeImmutable $ranOn;

    #[ORM\Column(type: Types::INTEGER)]
    private int $distanceMeters;

    #[ORM\Column(type: Types::INTEGER)]
    private int $durationSeconds;

    #[ORM\Column(length: 16, enumType: RunType::class)]
    private RunType $runType;

    #[ORM\Column(type: Types::INTEGER, nullable: true)]
    private ?int $elevationGainMeters = null;

    #[ORM\Column(type: Types::SMALLINT, nullable: true)]
    private ?int $rpe = null;

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $notes = null;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $createdAt;

    public function __construct(
        User $owner,
        \DateTimeImmutable $ranOn,
        int $distanceMeters,
        int $durationSeconds,
        RunType $runType = RunType::Run,
    ) {
        $this->id = Uuid::v7();
        $this->owner = $owner;
        $this->ranOn = $ranOn;
        $this->distanceMeters = $distanceMeters;
        $this->durationSeconds = $durationSeconds;
        $this->runType = $runType;
        $this->createdAt = new \DateTimeImmutable();
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getOwner(): User
    {
        return $this->owner;
    }

    public function getRanOn(): \DateTimeImmutable
    {
        return $this->ranOn;
    }

    public function setRanOn(\DateTimeImmutable $ranOn): void
    {
        $this->ranOn = $ranOn;
    }

    public function getDistanceMeters(): int
    {
        return $this->distanceMeters;
    }

    public function setDistanceMeters(int $distanceMeters): void
    {
        $this->distanceMeters = $distanceMeters;
    }

    public function getDurationSeconds(): int
    {
        return $this->durationSeconds;
    }

    public function setDurationSeconds(int $durationSeconds): void
    {
        $this->durationSeconds = $durationSeconds;
    }

    public function getRunType(): RunType
    {
        return $this->runType;
    }

    public function setRunType(RunType $runType): void
    {
        $this->runType = $runType;
    }

    public function getElevationGainMeters(): ?int
    {
        return $this->elevationGainMeters;
    }

    public function setElevationGainMeters(?int $elevationGainMeters): void
    {
        $this->elevationGainMeters = $elevationGainMeters;
    }

    public function getRpe(): ?int
    {
        return $this->rpe;
    }

    public function setRpe(?int $rpe): void
    {
        $this->rpe = $rpe;
    }

    public function getNotes(): ?string
    {
        return $this->notes;
    }

    public function setNotes(?string $notes): void
    {
        $this->notes = null !== $notes && '' !== trim($notes) ? trim($notes) : null;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    /** Pace en secondes par km (arrondi). */
    public function paceSecondsPerKm(): ?int
    {
        if ($this->distanceMeters <= 0) {
            return null;
        }

        return (int) round($this->durationSeconds / ($this->distanceMeters / 1000));
    }
}
