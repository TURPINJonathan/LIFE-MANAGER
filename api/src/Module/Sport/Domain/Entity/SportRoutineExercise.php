<?php

declare(strict_types=1);

namespace App\Module\Sport\Domain\Entity;

use App\Module\Sport\Repository\SportRoutineExerciseRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Types\UuidType;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: SportRoutineExerciseRepository::class)]
#[ORM\Table(name: 'sport_routine_exercise')]
#[ORM\Index(name: 'idx_sport_routine_exercise_routine', columns: ['routine_id'])]
class SportRoutineExercise
{
    #[ORM\Id]
    #[ORM\Column(type: UuidType::NAME, unique: true)]
    private Uuid $id;

    #[ORM\ManyToOne(targetEntity: SportRoutine::class, inversedBy: 'exercises')]
    #[ORM\JoinColumn(name: 'routine_id', referencedColumnName: 'id', nullable: false, onDelete: 'CASCADE')]
    private SportRoutine $routine;

    #[ORM\ManyToOne(targetEntity: SportExercise::class)]
    #[ORM\JoinColumn(name: 'exercise_id', referencedColumnName: 'id', nullable: false, onDelete: 'RESTRICT')]
    private SportExercise $exercise;

    #[ORM\Column(type: Types::INTEGER)]
    private int $position;

    /** Nombre de séries suggérées. */
    #[ORM\Column(type: Types::INTEGER)]
    private int $targetSets;

    #[ORM\Column(type: Types::INTEGER, nullable: true)]
    private ?int $targetReps = null;

    #[ORM\Column(type: Types::INTEGER, nullable: true)]
    private ?int $targetWeightGrams = null;

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $notes = null;

    public function __construct(
        SportRoutine $routine,
        SportExercise $exercise,
        int $position = 0,
        int $targetSets = 3,
    ) {
        $this->id = Uuid::v7();
        $this->routine = $routine;
        $this->exercise = $exercise;
        $this->position = $position;
        $this->targetSets = $targetSets;
        $routine->addExercise($this);
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getRoutine(): SportRoutine
    {
        return $this->routine;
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

    public function getTargetSets(): int
    {
        return $this->targetSets;
    }

    public function setTargetSets(int $targetSets): void
    {
        $this->targetSets = $targetSets;
    }

    public function getTargetReps(): ?int
    {
        return $this->targetReps;
    }

    public function setTargetReps(?int $targetReps): void
    {
        $this->targetReps = $targetReps;
    }

    public function getTargetWeightGrams(): ?int
    {
        return $this->targetWeightGrams;
    }

    public function setTargetWeightGrams(?int $targetWeightGrams): void
    {
        $this->targetWeightGrams = $targetWeightGrams;
    }

    public function getNotes(): ?string
    {
        return $this->notes;
    }

    public function setNotes(?string $notes): void
    {
        $this->notes = null !== $notes && '' !== trim($notes) ? trim($notes) : null;
    }
}
