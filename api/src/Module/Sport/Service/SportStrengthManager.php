<?php

declare(strict_types=1);

namespace App\Module\Sport\Service;

use App\Module\Security\Contract\Service\ICurrentUserAccessor;
use App\Module\Sport\Domain\Entity\SportExercise;
use App\Module\Sport\Domain\Entity\SportRoutine;
use App\Module\Sport\Domain\Entity\SportRoutineExercise;
use App\Module\Sport\Domain\Entity\SportSet;
use App\Module\Sport\Domain\Entity\SportWorkout;
use App\Module\Sport\Domain\Entity\SportWorkoutExercise;
use App\Module\Sport\Domain\Enum\MuscleGroup;
use App\Module\Sport\Domain\Enum\SportRoutineKind;
use App\Module\Sport\Exception\InvalidSportException;
use App\Module\Sport\Exception\SportNotFoundException;
use App\Module\Sport\Repository\SportExerciseRepository;
use App\Module\Sport\Repository\SportRoutineRepository;
use App\Module\Sport\Repository\SportWorkoutExerciseRepository;
use App\Module\Sport\Repository\SportWorkoutRepository;
use Symfony\Component\Uid\Uuid;

final class SportStrengthManager
{
    public function __construct(
        private readonly SportExerciseRepository $exercises,
        private readonly SportWorkoutRepository $workouts,
        private readonly SportWorkoutExerciseRepository $workoutExercises,
        private readonly SportRoutineRepository $routines,
        private readonly ICurrentUserAccessor $users,
    ) {
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function listExercises(bool $includeArchived = false): array
    {
        $result = [];
        foreach ($this->exercises->listForOwner($this->users->requireUser(), $includeArchived) as $exercise) {
            $result[] = $this->serializeExercise($exercise);
        }

        return $result;
    }

    /**
     * @param array<string, mixed> $data
     *
     * @return array<string, mixed>
     */
    public function createExercise(array $data): array
    {
        $name = trim((string) ($data['name'] ?? ''));
        if ('' === $name) {
            throw new InvalidSportException('Le champ "name" est requis.');
        }
        $exercise = new SportExercise($this->users->requireUser(), $name, $this->parseMuscleGroups($data));
        if (isset($data['notes']) && \is_string($data['notes'])) {
            $exercise->setNotes($data['notes']);
        }
        $this->exercises->save($exercise);

        return $this->serializeExercise($exercise);
    }

    /**
     * @param array<string, mixed> $data
     *
     * @return array<string, mixed>
     */
    public function updateExercise(string $id, array $data): array
    {
        $exercise = $this->requireExercise($id);
        if (isset($data['name'])) {
            $name = trim((string) $data['name']);
            if ('' === $name) {
                throw new InvalidSportException('Le champ "name" est requis.');
            }
            $exercise->setName($name);
        }
        if (\array_key_exists('muscleGroups', $data) || \array_key_exists('muscleGroup', $data)) {
            $exercise->setMuscleGroups($this->parseMuscleGroups($data));
        }
        if (\array_key_exists('notes', $data)) {
            $exercise->setNotes(\is_string($data['notes']) ? $data['notes'] : null);
        }
        $this->exercises->save($exercise);

        return $this->serializeExercise($exercise);
    }

    /**
     * @return array<string, mixed>
     */
    public function archiveExercise(string $id): array
    {
        $exercise = $this->requireExercise($id);
        $exercise->archive();
        $this->exercises->save($exercise);

        return $this->serializeExercise($exercise);
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function listWorkouts(string $from, string $to): array
    {
        $owner = $this->users->requireUser();
        $fromDate = SportSupport::parseDate($from, 'from');
        $toDate = SportSupport::parseDate($to, 'to');
        $result = [];
        foreach ($this->workouts->listForOwnerBetween($owner, $fromDate, $toDate) as $workout) {
            $result[] = $this->serializeWorkout($workout, false);
        }

        return $result;
    }

    /**
     * @return array<string, mixed>
     */
    public function getWorkout(string $id): array
    {
        return $this->serializeWorkout($this->requireWorkout($id), true);
    }

    /**
     * @param array<string, mixed> $data
     *
     * @return array<string, mixed>
     */
    public function createWorkout(array $data): array
    {
        $owner = $this->users->requireUser();
        $date = SportSupport::parseDate((string) ($data['performedOn'] ?? ''), 'performedOn');
        $workout = new SportWorkout($owner, $date);
        $this->applyWorkoutMeta($workout, $data);
        $this->replaceWorkoutExercises($workout, $data['exercises'] ?? []);
        $this->workouts->save($workout);

        return $this->serializeWorkout($workout, true);
    }

    /**
     * @param array<string, mixed> $data
     *
     * @return array<string, mixed>
     */
    public function updateWorkout(string $id, array $data): array
    {
        $workout = $this->requireWorkout($id);
        if (isset($data['performedOn'])) {
            $workout->setPerformedOn(SportSupport::parseDate((string) $data['performedOn'], 'performedOn'));
        }
        $this->applyWorkoutMeta($workout, $data);
        if (\array_key_exists('exercises', $data)) {
            $workout->clearExercises();
            $this->replaceWorkoutExercises($workout, $data['exercises'] ?? []);
        }
        $this->workouts->save($workout);

        return $this->serializeWorkout($workout, true);
    }

    public function deleteWorkout(string $id): void
    {
        $this->workouts->remove($this->requireWorkout($id));
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function listRoutines(bool $includeArchived = false): array
    {
        $result = [];
        foreach ($this->routines->listForOwner($this->users->requireUser(), $includeArchived) as $routine) {
            $result[] = $this->serializeRoutine($routine);
        }

        return $result;
    }

    /**
     * @param array<string, mixed> $data
     *
     * @return array<string, mixed>
     */
    public function createRoutine(array $data): array
    {
        $name = trim((string) ($data['name'] ?? ''));
        if ('' === $name) {
            throw new InvalidSportException('Le champ "name" est requis.');
        }
        $kind = $this->parseRoutineKind($data['kind'] ?? SportRoutineKind::Strength->value);
        $routine = new SportRoutine($this->users->requireUser(), $name, $kind);
        if (isset($data['notes']) && \is_string($data['notes'])) {
            $routine->setNotes($data['notes']);
        }
        $this->applyRoutineExercises($routine, $data['exercises'] ?? []);
        $this->routines->save($routine);

        return $this->serializeRoutine($routine);
    }

    /**
     * Crée un modèle muscu à partir d’une séance existante.
     *
     * @return array<string, mixed>
     */
    public function createRoutineFromWorkout(string $workoutId, ?string $name = null): array
    {
        $workout = $this->requireWorkout($workoutId);
        $routineName = null !== $name && '' !== trim($name)
            ? trim($name)
            : ('Modèle du '.$workout->getPerformedOn()->format('d/m/Y'));
        $routine = new SportRoutine($workout->getOwner(), $routineName, SportRoutineKind::Strength);
        $pos = 0;
        foreach ($workout->getExercises() as $we) {
            $working = [];
            foreach ($we->getSets() as $set) {
                if (!$set->isWarmup()) {
                    $working[] = $set;
                }
            }
            $re = new SportRoutineExercise($routine, $we->getExercise(), $pos++, max(1, \count($working)));
            if (\count($working) > 0) {
                $last = $working[\count($working) - 1];
                $re->setTargetReps($last->getReps());
                $re->setTargetWeightGrams($last->getWeightGrams());
            }
            $re->setNotes($we->getNotes());
        }
        $this->routines->save($routine);

        return $this->serializeRoutine($routine);
    }

    /**
     * @param array<string, mixed> $data
     *
     * @return array<string, mixed>
     */
    public function updateRoutine(string $id, array $data): array
    {
        $routine = $this->requireRoutine($id);
        if (isset($data['name'])) {
            $name = trim((string) $data['name']);
            if ('' === $name) {
                throw new InvalidSportException('Le champ "name" est requis.');
            }
            $routine->setName($name);
        }
        if (isset($data['kind'])) {
            $routine->setKind($this->parseRoutineKind($data['kind']));
        }
        if (\array_key_exists('notes', $data)) {
            $routine->setNotes(\is_string($data['notes']) ? $data['notes'] : null);
        }
        if (SportRoutineKind::Other === $routine->getKind()) {
            $routine->clearExercises();
        } elseif (\array_key_exists('exercises', $data)) {
            $routine->clearExercises();
            $this->applyRoutineExercises($routine, $data['exercises']);
        } elseif ($routine->getExercises()->isEmpty()) {
            throw new InvalidSportException('Un modèle de musculation doit contenir au moins un exercice.');
        }
        $this->routines->save($routine);

        return $this->serializeRoutine($routine);
    }

    /**
     * @return array<string, mixed>
     */
    public function archiveRoutine(string $id): array
    {
        $routine = $this->requireRoutine($id);
        $routine->archive();
        $this->routines->save($routine);

        return $this->serializeRoutine($routine);
    }

    /**
     * Démarre une séance préremplie depuis une routine.
     *
     * @return array<string, mixed>
     */
    public function startRoutine(string $id, ?string $performedOn = null): array
    {
        $routine = $this->requireRoutine($id);
        if (SportRoutineKind::Strength !== $routine->getKind()) {
            throw new InvalidSportException('Seuls les modèles de musculation peuvent démarrer une séance.');
        }
        if ($routine->getExercises()->isEmpty()) {
            throw new InvalidSportException('Ce modèle n’a aucun exercice.');
        }
        $date = null !== $performedOn
            ? SportSupport::parseDate($performedOn, 'performedOn')
            : new \DateTimeImmutable('today');
        $workout = new SportWorkout($routine->getOwner(), $date);
        $pos = 0;
        foreach ($routine->getExercises() as $re) {
            $exercise = $re->getExercise();
            $we = new SportWorkoutExercise($workout, $exercise, $pos++);
            $we->setNotes($re->getNotes());
            if ($this->isCardioExercise($exercise)) {
                continue;
            }
            $reps = $re->getTargetReps() ?? 10;
            $weight = $re->getTargetWeightGrams() ?? 0;
            for ($i = 0; $i < $re->getTargetSets(); ++$i) {
                new SportSet($we, $reps, $weight, $i);
            }
        }
        $this->workouts->save($workout);

        return $this->serializeWorkout($workout, true);
    }

    /**
     * Dernière performance d’un exercice (suggestions).
     *
     * @return array<string, mixed>|null
     */
    public function lastPerformance(string $exerciseId): ?array
    {
        $exercise = $this->requireExercise($exerciseId);
        $we = $this->workoutExercises->findLatestForExercise($exercise, $this->users->requireUser());
        if (null === $we) {
            return null;
        }

        return $this->serializeWorkoutExercise($we);
    }

    private function requireExercise(string $id): SportExercise
    {
        try {
            $uuid = Uuid::fromString($id);
        } catch (\InvalidArgumentException) {
            throw new SportNotFoundException();
        }
        $exercise = $this->exercises->findOwned($uuid, $this->users->requireUser());
        if (null === $exercise) {
            throw new SportNotFoundException();
        }

        return $exercise;
    }

    private function requireWorkout(string $id): SportWorkout
    {
        try {
            $uuid = Uuid::fromString($id);
        } catch (\InvalidArgumentException) {
            throw new SportNotFoundException();
        }
        $workout = $this->workouts->findOwned($uuid, $this->users->requireUser());
        if (null === $workout) {
            throw new SportNotFoundException();
        }

        return $workout;
    }

    private function requireRoutine(string $id): SportRoutine
    {
        try {
            $uuid = Uuid::fromString($id);
        } catch (\InvalidArgumentException) {
            throw new SportNotFoundException();
        }
        $routine = $this->routines->findOwned($uuid, $this->users->requireUser());
        if (null === $routine || $routine->isArchived()) {
            throw new SportNotFoundException();
        }

        return $routine;
    }

    /**
     * @param array<string, mixed> $data
     */
    private function applyWorkoutMeta(SportWorkout $workout, array $data): void
    {
        if (\array_key_exists('title', $data)) {
            $workout->setTitle(\is_string($data['title']) ? $data['title'] : null);
        }
        if (\array_key_exists('durationSeconds', $data)) {
            $workout->setDurationSeconds(SportSupport::optionalPositiveInt($data['durationSeconds'], 'durationSeconds'));
        }
        if (\array_key_exists('notes', $data)) {
            $workout->setNotes(\is_string($data['notes']) ? $data['notes'] : null);
        }
    }

    /**
     * @param mixed $items
     */
    private function replaceWorkoutExercises(SportWorkout $workout, mixed $items): void
    {
        if (!\is_array($items)) {
            throw new InvalidSportException('Le champ "exercises" doit être un tableau.');
        }
        $pos = 0;
        foreach ($items as $item) {
            if (!\is_array($item)) {
                throw new InvalidSportException('Exercice de séance invalide.');
            }
            $exerciseId = (string) ($item['exerciseId'] ?? '');
            $exercise = $this->requireExercise($exerciseId);
            $we = new SportWorkoutExercise($workout, $exercise, $pos++);
            if (isset($item['notes']) && \is_string($item['notes'])) {
                $we->setNotes($item['notes']);
            }
            if ($this->isCardioExercise($exercise)) {
                continue;
            }
            $sets = $item['sets'] ?? [];
            if (!\is_array($sets) || [] === $sets) {
                throw new InvalidSportException('Chaque exercice doit avoir au moins une série.');
            }
            $setPos = 0;
            foreach ($sets as $setData) {
                if (!\is_array($setData)) {
                    throw new InvalidSportException('Série invalide.');
                }
                $reps = SportSupport::requirePositiveInt($setData['reps'] ?? null, 'reps');
                $weight = SportSupport::optionalPositiveInt($setData['weightGrams'] ?? 0, 'weightGrams') ?? 0;
                $warmup = !empty($setData['isWarmup']);
                $set = new SportSet($we, $reps, $weight, $setPos++, $warmup);
                if (\array_key_exists('rpe', $setData)) {
                    $set->setRpe(SportSupport::optionalRpe($setData['rpe']));
                }
            }
        }
    }

    private function isCardioExercise(SportExercise $exercise): bool
    {
        foreach ($exercise->getMuscleGroups() as $group) {
            if (MuscleGroup::Cardio === $group) {
                return true;
            }
        }

        return false;
    }

    private function parseRoutineKind(mixed $value): SportRoutineKind
    {
        $kind = SportRoutineKind::tryFrom((string) $value);
        if (null === $kind) {
            throw new InvalidSportException('Type de modèle invalide.');
        }

        return $kind;
    }

    /**
     * @param mixed $items
     */
    private function applyRoutineExercises(SportRoutine $routine, mixed $items): void
    {
        if (SportRoutineKind::Other === $routine->getKind()) {
            return;
        }
        if (!\is_array($items)) {
            throw new InvalidSportException('Le champ "exercises" doit être un tableau.');
        }
        if ([] === $items) {
            throw new InvalidSportException('Un modèle de musculation doit contenir au moins un exercice.');
        }
        $this->replaceRoutineExercises($routine, $items);
    }

    /**
     * @param mixed $items
     */
    private function replaceRoutineExercises(SportRoutine $routine, mixed $items): void
    {
        if (!\is_array($items)) {
            throw new InvalidSportException('Le champ "exercises" doit être un tableau.');
        }
        $pos = 0;
        foreach ($items as $item) {
            if (!\is_array($item)) {
                throw new InvalidSportException('Exercice de modèle invalide.');
            }
            $exercise = $this->requireExercise((string) ($item['exerciseId'] ?? ''));
            $targetSets = $this->isCardioExercise($exercise)
                ? 1
                : SportSupport::requirePositiveInt($item['targetSets'] ?? 3, 'targetSets');
            $re = new SportRoutineExercise($routine, $exercise, $pos++, $targetSets);
            if (\array_key_exists('targetReps', $item)) {
                $re->setTargetReps(SportSupport::optionalPositiveInt($item['targetReps'], 'targetReps'));
            }
            if (\array_key_exists('targetWeightGrams', $item)) {
                $re->setTargetWeightGrams(SportSupport::optionalPositiveInt($item['targetWeightGrams'], 'targetWeightGrams'));
            }
            if (isset($item['notes']) && \is_string($item['notes'])) {
                $re->setNotes($item['notes']);
            }
        }
    }

    /**
     * @return array<string, mixed>
     */
    /**
     * @param array<string, mixed> $data
     *
     * @return list<MuscleGroup>
     */
    private function parseMuscleGroups(array $data): array
    {
        $raw = $data['muscleGroups'] ?? null;
        if (null === $raw && isset($data['muscleGroup'])) {
            $raw = [$data['muscleGroup']];
        }
        if (!\is_array($raw) || [] === $raw) {
            throw new InvalidSportException('Sélectionne au moins un groupe musculaire.');
        }
        $groups = [];
        foreach ($raw as $item) {
            $group = MuscleGroup::tryFrom((string) $item);
            if (null === $group) {
                throw new InvalidSportException('Groupe musculaire invalide.');
            }
            $groups[$group->value] = $group;
        }

        return array_values($groups);
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeExercise(SportExercise $exercise): array
    {
        $groups = array_map(
            static fn (MuscleGroup $group): string => $group->value,
            $exercise->getMuscleGroups(),
        );

        return [
            'id'           => (string) $exercise->getId(),
            'name'         => $exercise->getName(),
            'muscleGroups' => $groups,
            'notes'        => $exercise->getNotes(),
            'archivedAt'   => $exercise->getArchivedAt()?->format(\DateTimeInterface::ATOM),
            'createdAt'    => $exercise->getCreatedAt()->format(\DateTimeInterface::ATOM),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function serializeWorkout(SportWorkout $workout, bool $detail): array
    {
        $muscleGroups = [];
        foreach ($workout->getExercises() as $we) {
            foreach ($we->getExercise()->getMuscleGroups() as $group) {
                $muscleGroups[$group->value] = $group->value;
            }
        }
        $payload = [
            'id'              => (string) $workout->getId(),
            'performedOn'     => $workout->getPerformedOn()->format('Y-m-d'),
            'title'           => $workout->getTitle(),
            'durationSeconds' => $workout->getDurationSeconds(),
            'notes'           => $workout->getNotes(),
            'exerciseCount'   => $workout->getExercises()->count(),
            'volumeGrams'     => $workout->volumeGrams(),
            'muscleGroups'    => array_values($muscleGroups),
            'createdAt'       => $workout->getCreatedAt()->format(\DateTimeInterface::ATOM),
        ];
        if ($detail) {
            $exercises = [];
            foreach ($workout->getExercises() as $we) {
                $exercises[] = $this->serializeWorkoutExercise($we);
            }
            $payload['exercises'] = $exercises;
        }

        return $payload;
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeWorkoutExercise(SportWorkoutExercise $we): array
    {
        $sets = [];
        foreach ($we->getSets() as $set) {
            $sets[] = [
                'id'          => (string) $set->getId(),
                'position'    => $set->getPosition(),
                'reps'        => $set->getReps(),
                'weightGrams' => $set->getWeightGrams(),
                'isWarmup'    => $set->isWarmup(),
                'rpe'         => $set->getRpe(),
            ];
        }

        return [
            'id'       => (string) $we->getId(),
            'position' => $we->getPosition(),
            'notes'    => $we->getNotes(),
            'exercise' => $this->serializeExercise($we->getExercise()),
            'sets'     => $sets,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeRoutine(SportRoutine $routine): array
    {
        $exercises = [];
        $muscleGroups = [];
        foreach ($routine->getExercises() as $re) {
            foreach ($re->getExercise()->getMuscleGroups() as $group) {
                $muscleGroups[$group->value] = $group->value;
            }
            $exercises[] = [
                'id'                 => (string) $re->getId(),
                'position'           => $re->getPosition(),
                'targetSets'         => $re->getTargetSets(),
                'targetReps'         => $re->getTargetReps(),
                'targetWeightGrams'  => $re->getTargetWeightGrams(),
                'notes'              => $re->getNotes(),
                'exercise'           => $this->serializeExercise($re->getExercise()),
            ];
        }

        return [
            'id'            => (string) $routine->getId(),
            'name'          => $routine->getName(),
            'kind'          => $routine->getKind()->value,
            'notes'         => $routine->getNotes(),
            'exerciseCount' => \count($exercises),
            'muscleGroups'  => array_values($muscleGroups),
            'exercises'     => $exercises,
            'archivedAt'    => $routine->getArchivedAt()?->format(\DateTimeInterface::ATOM),
            'createdAt'     => $routine->getCreatedAt()->format(\DateTimeInterface::ATOM),
        ];
    }
}
