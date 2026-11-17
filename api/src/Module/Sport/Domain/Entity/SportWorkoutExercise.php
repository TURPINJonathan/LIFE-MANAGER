<?php

declare(strict_types=1);

namespace App\Module\Sport\Domain\Entity;

use App\Module\Sport\Repository\SportWorkoutExerciseRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Types\UuidType;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: SportWorkoutExerciseRepository::class)]
#[ORM\Table(name: 'sport_workout_exercise')]
#[ORM\Index(name: 'idx_sport_workout_exercise_workout', columns: ['workout_id'])]
class SportWorkoutExercise
{
    #[ORM\Id]
    #[ORM\Column(type: UuidType::NAME, unique: true)]
    private Uuid $id;

    #[ORM\ManyToOne(targetEntity: SportWorkout::class, inversedBy: 'exercises')]
    #[ORM\JoinColumn(name: 'workout_id', referencedColumnName: 'id', nullable: false, onDelete: 'CASCADE')]
    private SportWorkout $workout;

    #[ORM\ManyToOne(targetEntity: SportExercise::class)]
    #[ORM\JoinColumn(name: 'exercise_id', referencedColumnName: 'id', nullable: false, onDelete: 'RESTRICT')]
    private SportExercise $exercise;

    #[ORM\Column(type: Types::INTEGER)]
    private int $position;

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $notes = null;

    /** @var Collection<int, SportSet> */
    #[ORM\OneToMany(targetEntity: SportSet::class, mappedBy: 'workoutExercise', cascade: ['persist', 'remove'], orphanRemoval: true)]
    #[ORM\OrderBy(['position' => 'ASC'])]
    private Collection $sets;

    public function __construct(SportWorkout $workout, SportExercise $exercise, int $position = 0)
    {
        $this->id = Uuid::v7();
        $this->workout = $workout;
        $this->exercise = $exercise;
        $this->position = $position;
        $this->sets = new ArrayCollection();
        $workout->addExercise($this);
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getWorkout(): SportWorkout
    {
        return $this->workout;
    }

    public function getExercise(): SportExercise
    {
        return $this->exercise;
    }

    public function setExercise(SportExercise $exercise): void
    {
        $this->exercise = $exercise;
    }

    public function getPosition(): int
    {
        return $this->position;
    }

    public function setPosition(int $position): void
    {
        $this->position = $position;
    }

    public function getNotes(): ?string
    {
        return $this->notes;
    }

    public function setNotes(?string $notes): void
    {
        $this->notes = null !== $notes && '' !== trim($notes) ? trim($notes) : null;
    }

    /**
     * @return Collection<int, SportSet>
     */
    public function getSets(): Collection
    {
        return $this->sets;
    }

    public function addSet(SportSet $set): void
    {
        if (!$this->sets->contains($set)) {
            $this->sets->add($set);
        }
    }

    public function clearSets(): void
    {
        $this->sets->clear();
    }
}
