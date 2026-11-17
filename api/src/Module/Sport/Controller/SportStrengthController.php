<?php

declare(strict_types=1);

namespace App\Module\Sport\Controller;

use App\Module\Sport\Exception\InvalidSportException;
use App\Module\Sport\Exception\SportNotFoundException;
use App\Module\Sport\Service\SportStrengthManager;
use App\Shared\Http\JsonRequest;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final class SportStrengthController extends AbstractController
{
    public function __construct(private readonly SportStrengthManager $strength)
    {
    }

    #[Route('/api/sport/exercises', name: 'api_sport_exercises_list', methods: ['GET'])]
    public function listExercises(Request $request): JsonResponse
    {
        $include = filter_var($request->query->get('includeArchived'), \FILTER_VALIDATE_BOOLEAN);

        return new JsonResponse($this->strength->listExercises($include));
    }

    #[Route('/api/sport/exercises', name: 'api_sport_exercises_create', methods: ['POST'])]
    public function createExercise(Request $request): JsonResponse
    {
        try {
            return new JsonResponse($this->strength->createExercise(JsonRequest::body($request)), Response::HTTP_CREATED);
        } catch (InvalidSportException $e) {
            return JsonRequest::error($e, Response::HTTP_BAD_REQUEST);
        }
    }

    #[Route('/api/sport/exercises/{id}', name: 'api_sport_exercises_update', methods: ['PATCH'])]
    public function updateExercise(string $id, Request $request): JsonResponse
    {
        try {
            return new JsonResponse($this->strength->updateExercise($id, JsonRequest::body($request)));
        } catch (SportNotFoundException $e) {
            return JsonRequest::error($e, Response::HTTP_NOT_FOUND);
        } catch (InvalidSportException $e) {
            return JsonRequest::error($e, Response::HTTP_BAD_REQUEST);
        }
    }

    #[Route('/api/sport/exercises/{id}', name: 'api_sport_exercises_delete', methods: ['DELETE'])]
    public function archiveExercise(string $id): JsonResponse
    {
        try {
            return new JsonResponse($this->strength->archiveExercise($id));
        } catch (SportNotFoundException $e) {
            return JsonRequest::error($e, Response::HTTP_NOT_FOUND);
        }
    }

    #[Route('/api/sport/exercises/{id}/last-performance', name: 'api_sport_exercises_last', methods: ['GET'])]
    public function lastPerformance(string $id): JsonResponse
    {
        try {
            return new JsonResponse($this->strength->lastPerformance($id));
        } catch (SportNotFoundException $e) {
            return JsonRequest::error($e, Response::HTTP_NOT_FOUND);
        }
    }

    #[Route('/api/sport/workouts', name: 'api_sport_workouts_list', methods: ['GET'])]
    public function listWorkouts(Request $request): JsonResponse
    {
        try {
            return new JsonResponse($this->strength->listWorkouts(
                (string) $request->query->get('from', ''),
                (string) $request->query->get('to', ''),
            ));
        } catch (InvalidSportException $e) {
            return JsonRequest::error($e, Response::HTTP_BAD_REQUEST);
        }
    }

    #[Route('/api/sport/workouts', name: 'api_sport_workouts_create', methods: ['POST'])]
    public function createWorkout(Request $request): JsonResponse
    {
        try {
            return new JsonResponse($this->strength->createWorkout(JsonRequest::body($request)), Response::HTTP_CREATED);
        } catch (SportNotFoundException $e) {
            return JsonRequest::error($e, Response::HTTP_NOT_FOUND);
        } catch (InvalidSportException $e) {
            return JsonRequest::error($e, Response::HTTP_BAD_REQUEST);
        }
    }

    #[Route('/api/sport/workouts/{id}', name: 'api_sport_workouts_get', methods: ['GET'])]
    public function getWorkout(string $id): JsonResponse
    {
        try {
            return new JsonResponse($this->strength->getWorkout($id));
        } catch (SportNotFoundException $e) {
            return JsonRequest::error($e, Response::HTTP_NOT_FOUND);
        }
    }

    #[Route('/api/sport/workouts/{id}', name: 'api_sport_workouts_update', methods: ['PATCH'])]
    public function updateWorkout(string $id, Request $request): JsonResponse
    {
        try {
            return new JsonResponse($this->strength->updateWorkout($id, JsonRequest::body($request)));
        } catch (SportNotFoundException $e) {
            return JsonRequest::error($e, Response::HTTP_NOT_FOUND);
        } catch (InvalidSportException $e) {
            return JsonRequest::error($e, Response::HTTP_BAD_REQUEST);
        }
    }

    #[Route('/api/sport/workouts/{id}', name: 'api_sport_workouts_delete', methods: ['DELETE'])]
    public function deleteWorkout(string $id): JsonResponse
    {
        try {
            $this->strength->deleteWorkout($id);

            return new JsonResponse(null, Response::HTTP_NO_CONTENT);
        } catch (SportNotFoundException $e) {
            return JsonRequest::error($e, Response::HTTP_NOT_FOUND);
        }
    }

    #[Route('/api/sport/workouts/{id}/save-as-routine', name: 'api_sport_workouts_as_routine', methods: ['POST'])]
    public function saveAsRoutine(string $id, Request $request): JsonResponse
    {
        $data = JsonRequest::body($request);
        $name = isset($data['name']) && \is_string($data['name']) ? $data['name'] : null;
        try {
            return new JsonResponse($this->strength->createRoutineFromWorkout($id, $name), Response::HTTP_CREATED);
        } catch (SportNotFoundException $e) {
            return JsonRequest::error($e, Response::HTTP_NOT_FOUND);
        } catch (InvalidSportException $e) {
            return JsonRequest::error($e, Response::HTTP_BAD_REQUEST);
        }
    }

    #[Route('/api/sport/routines', name: 'api_sport_routines_list', methods: ['GET'])]
    public function listRoutines(): JsonResponse
    {
        return new JsonResponse($this->strength->listRoutines());
    }

    #[Route('/api/sport/routines', name: 'api_sport_routines_create', methods: ['POST'])]
    public function createRoutine(Request $request): JsonResponse
    {
        try {
            return new JsonResponse($this->strength->createRoutine(JsonRequest::body($request)), Response::HTTP_CREATED);
        } catch (SportNotFoundException $e) {
            return JsonRequest::error($e, Response::HTTP_NOT_FOUND);
        } catch (InvalidSportException $e) {
            return JsonRequest::error($e, Response::HTTP_BAD_REQUEST);
        }
    }

    #[Route('/api/sport/routines/{id}', name: 'api_sport_routines_update', methods: ['PATCH'])]
    public function updateRoutine(string $id, Request $request): JsonResponse
    {
        try {
            return new JsonResponse($this->strength->updateRoutine($id, JsonRequest::body($request)));
        } catch (SportNotFoundException $e) {
            return JsonRequest::error($e, Response::HTTP_NOT_FOUND);
        } catch (InvalidSportException $e) {
            return JsonRequest::error($e, Response::HTTP_BAD_REQUEST);
        }
    }

    #[Route('/api/sport/routines/{id}', name: 'api_sport_routines_delete', methods: ['DELETE'])]
    public function archiveRoutine(string $id): JsonResponse
    {
        try {
            return new JsonResponse($this->strength->archiveRoutine($id));
        } catch (SportNotFoundException $e) {
            return JsonRequest::error($e, Response::HTTP_NOT_FOUND);
        }
    }

    #[Route('/api/sport/routines/{id}/start', name: 'api_sport_routines_start', methods: ['POST'])]
    public function startRoutine(string $id, Request $request): JsonResponse
    {
        $data = JsonRequest::body($request);
        $date = isset($data['performedOn']) && \is_string($data['performedOn']) ? $data['performedOn'] : null;
        try {
            return new JsonResponse($this->strength->startRoutine($id, $date), Response::HTTP_CREATED);
        } catch (SportNotFoundException $e) {
            return JsonRequest::error($e, Response::HTTP_NOT_FOUND);
        } catch (InvalidSportException $e) {
            return JsonRequest::error($e, Response::HTTP_BAD_REQUEST);
        }
    }
}
