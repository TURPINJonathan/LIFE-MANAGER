<?php

declare(strict_types=1);

namespace App\Module\Sport\Controller;

use App\Module\Sport\Exception\InvalidSportException;
use App\Module\Sport\Exception\SportNotFoundException;
use App\Module\Sport\Service\SportRunManager;
use App\Shared\Http\JsonRequest;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final class SportRunController extends AbstractController
{
    public function __construct(private readonly SportRunManager $runs)
    {
    }

    #[Route('/api/sport/runs', name: 'api_sport_runs_list', methods: ['GET'])]
    public function list(Request $request): JsonResponse
    {
        try {
            return new JsonResponse($this->runs->list(
                (string) $request->query->get('from', ''),
                (string) $request->query->get('to', ''),
            ));
        } catch (InvalidSportException $e) {
            return JsonRequest::error($e, Response::HTTP_BAD_REQUEST);
        }
    }

    #[Route('/api/sport/runs', name: 'api_sport_runs_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        try {
            return new JsonResponse($this->runs->create(JsonRequest::body($request)), Response::HTTP_CREATED);
        } catch (InvalidSportException $e) {
            return JsonRequest::error($e, Response::HTTP_BAD_REQUEST);
        }
    }

    #[Route('/api/sport/runs/{id}', name: 'api_sport_runs_update', methods: ['PATCH'])]
    public function update(string $id, Request $request): JsonResponse
    {
        try {
            return new JsonResponse($this->runs->update($id, JsonRequest::body($request)));
        } catch (SportNotFoundException $e) {
            return JsonRequest::error($e, Response::HTTP_NOT_FOUND);
        } catch (InvalidSportException $e) {
            return JsonRequest::error($e, Response::HTTP_BAD_REQUEST);
        }
    }

    #[Route('/api/sport/runs/{id}', name: 'api_sport_runs_delete', methods: ['DELETE'])]
    public function delete(string $id): JsonResponse
    {
        try {
            $this->runs->delete($id);

            return new JsonResponse(null, Response::HTTP_NO_CONTENT);
        } catch (SportNotFoundException $e) {
            return JsonRequest::error($e, Response::HTTP_NOT_FOUND);
        }
    }
}
