<?php

declare(strict_types=1);

namespace App\Module\Sport\Domain\Entity;

use App\Module\Security\Domain\Entity\User;
use App\Module\Sport\Repository\SportWorkoutRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Types\UuidType;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: SportWorkoutRepository::class)]
#[ORM\Table(name: 'sport_workout')]
#[ORM\Index(name: 'idx_sport_workout_owner_date', columns: ['owner_id', 'performed_on'])]
class SportWorkout
{
    #[ORM\Id]
    #[ORM\Column(type: UuidType::NAME, unique: true)]
    private Uuid $id;

    #[ORM\ManyToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(name: 'owner_id', referencedColumnName: 'id', nullable: false, onDelete: 'CASCADE')]
    private User $owner;

    #[ORM\Column(type: Types::DATE_IMMUTABLE)]
    private \DateTimeImmutable $performedOn;

    #[ORM\Column(length: 160, nullable: true)]
    private ?string $title = null;

    #[ORM\Column(type: Types::INTEGER, nullable: true)]
    private ?int $durationSeconds = null;

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $notes = null;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $createdAt;

    /** @var Collection<int, SportWorkoutExercise> */
    #[ORM\OneToMany(targetEntity: SportWorkoutExercise::class, mappedBy: 'workout', cascade: ['persist', 'remove'], orphanRemoval: true)]
    #[ORM\OrderBy(['position' => 'ASC'])]
    private Collection $exercises;

    public function __construct(User $owner, \DateTimeImmutable $performedOn)
    {
        $this->id = Uuid::v7();
        $this->owner = $owner;
        $this->performedOn = $performedOn;
        $this->createdAt = new \DateTimeImmutable();
        $this->exercises = new ArrayCollection();
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getOwner(): User
    {
        return $this->owner;
    }

    public function getPerformedOn(): \DateTimeImmutable
    {
        return $this->performedOn;
    }

    public function setPerformedOn(\DateTimeImmutable $performedOn): void
    {
        $this->performedOn = $performedOn;
    }

    public function getTitle(): ?string
    {
        return $this->title;
    }

    public function setTitle(?string $title): void
    {
        $this->title = null !== $title && '' !== trim($title) ? trim($title) : null;
    }

    public function getDurationSeconds(): ?int
    {
        return $this->durationSeconds;
    }

    public function setDurationSeconds(?int $durationSeconds): void
    {
        $this->durationSeconds = $durationSeconds;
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

    /**
     * @return Collection<int, SportWorkoutExercise>
     */
    public function getExercises(): Collection
    {
        return $this->exercises;
    }

    public function addExercise(SportWorkoutExercise $exercise): void
    {
        if (!$this->exercises->contains($exercise)) {
            $this->exercises->add($exercise);
        }
    }

    public function clearExercises(): void
    {
        $this->exercises->clear();
    }

    /** Tonnage = somme reps × poids (séries hors échauffement). */
    public function volumeGrams(): int
    {
        $total = 0;
        foreach ($this->exercises as $we) {
            foreach ($we->getSets() as $set) {
                if ($set->isWarmup()) {
                    continue;
                }
                $total += $set->getReps() * $set->getWeightGrams();
            }
        }

        return $total;
    }
}
