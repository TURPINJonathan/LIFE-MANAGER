<?php

declare(strict_types=1);

namespace App\Module\Sport\Domain\Entity;

use App\Module\Sport\Repository\SportSetRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Types\UuidType;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: SportSetRepository::class)]
#[ORM\Table(name: 'sport_set')]
#[ORM\Index(name: 'idx_sport_set_workout_exercise', columns: ['workout_exercise_id'])]
class SportSet
{
    #[ORM\Id]
    #[ORM\Column(type: UuidType::NAME, unique: true)]
    private Uuid $id;

    #[ORM\ManyToOne(targetEntity: SportWorkoutExercise::class, inversedBy: 'sets')]
    #[ORM\JoinColumn(name: 'workout_exercise_id', referencedColumnName: 'id', nullable: false, onDelete: 'CASCADE')]
    private SportWorkoutExercise $workoutExercise;

    #[ORM\Column(type: Types::INTEGER)]
    private int $position;

    #[ORM\Column(type: Types::INTEGER)]
    private int $reps;

    #[ORM\Column(type: Types::INTEGER)]
    private int $weightGrams;

    #[ORM\Column(type: Types::BOOLEAN)]
    private bool $isWarmup = false;

    #[ORM\Column(type: Types::SMALLINT, nullable: true)]
    private ?int $rpe = null;

    public function __construct(
        SportWorkoutExercise $workoutExercise,
        int $reps,
        int $weightGrams = 0,
        int $position = 0,
        bool $isWarmup = false,
    ) {
        $this->id = Uuid::v7();
        $this->workoutExercise = $workoutExercise;
        $this->reps = $reps;
        $this->weightGrams = $weightGrams;
        $this->position = $position;
        $this->isWarmup = $isWarmup;
        $workoutExercise->addSet($this);
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getWorkoutExercise(): SportWorkoutExercise
    {
        return $this->workoutExercise;
    }

    public function getPosition(): int
    {
        return $this->position;
    }

    public function setPosition(int $position): void
    {
        $this->position = $position;
    }

    public function getReps(): int
    {
        return $this->reps;
    }

    public function setReps(int $reps): void
    {
        $this->reps = $reps;
    }

    public function getWeightGrams(): int
    {
        return $this->weightGrams;
    }

    public function setWeightGrams(int $weightGrams): void
    {
        $this->weightGrams = $weightGrams;
    }

    public function isWarmup(): bool
    {
        return $this->isWarmup;
    }

    public function setIsWarmup(bool $isWarmup): void
    {
        $this->isWarmup = $isWarmup;
    }

    public function getRpe(): ?int
    {
        return $this->rpe;
    }

    public function setRpe(?int $rpe): void
    {
        $this->rpe = $rpe;
    }
}
