<?php

declare(strict_types=1);

namespace App\Module\Sport\Controller;

use App\Module\Sport\Exception\InvalidSportException;
use App\Module\Sport\Exception\SportNotFoundException;
use App\Module\Sport\Service\SportBodyManager;
use App\Shared\Http\JsonRequest;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final class SportBodyController extends AbstractController
{
    public function __construct(private readonly SportBodyManager $body)
    {
    }

    #[Route('/api/sport/body-logs', name: 'api_sport_body_logs_list', methods: ['GET'])]
    public function listLogs(Request $request): JsonResponse
    {
        $from = (string) $request->query->get('from', '');
        $to = (string) $request->query->get('to', '');
        try {
            return new JsonResponse($this->body->listLogs($from, $to));
        } catch (InvalidSportException $e) {
            return JsonRequest::error($e, Response::HTTP_BAD_REQUEST);
        }
    }

    #[Route('/api/sport/body-logs', name: 'api_sport_body_logs_create', methods: ['POST'])]
    public function createLog(Request $request): JsonResponse
    {
        try {
            return new JsonResponse($this->body->createLog(JsonRequest::body($request)), Response::HTTP_CREATED);
        } catch (InvalidSportException $e) {
            return JsonRequest::error($e, Response::HTTP_BAD_REQUEST);
        }
    }

    #[Route('/api/sport/body-logs/{id}', name: 'api_sport_body_logs_update', methods: ['PATCH'])]
    public function updateLog(string $id, Request $request): JsonResponse
    {
        try {
            return new JsonResponse($this->body->updateLog($id, JsonRequest::body($request)));
        } catch (SportNotFoundException $e) {
            return JsonRequest::error($e, Response::HTTP_NOT_FOUND);
        } catch (InvalidSportException $e) {
            return JsonRequest::error($e, Response::HTTP_BAD_REQUEST);
        }
    }

    #[Route('/api/sport/body-logs/{id}', name: 'api_sport_body_logs_delete', methods: ['DELETE'])]
    public function deleteLog(string $id): JsonResponse
    {
        try {
            $this->body->deleteLog($id);

            return new JsonResponse(null, Response::HTTP_NO_CONTENT);
        } catch (SportNotFoundException $e) {
            return JsonRequest::error($e, Response::HTTP_NOT_FOUND);
        }
    }

    #[Route('/api/sport/progress-photos', name: 'api_sport_photos_list', methods: ['GET'])]
    public function listPhotos(Request $request): JsonResponse
    {
        $from = (string) $request->query->get('from', '');
        $to = (string) $request->query->get('to', '');
        try {
            return new JsonResponse($this->body->listPhotos($from, $to));
        } catch (InvalidSportException $e) {
            return JsonRequest::error($e, Response::HTTP_BAD_REQUEST);
        }
    }

    #[Route('/api/sport/progress-photos', name: 'api_sport_photos_create', methods: ['POST'])]
    public function createPhoto(Request $request): JsonResponse
    {
        $file = $request->files->get('file');
        if (!$file instanceof \Symfony\Component\HttpFoundation\File\UploadedFile) {
            return JsonRequest::error(new InvalidSportException('Fichier image requis.'), Response::HTTP_BAD_REQUEST);
        }
        $takenOn = (string) $request->request->get('takenOn', '');
        $pose = (string) $request->request->get('pose', '');
        $notes = $request->request->get('notes');
        try {
            return new JsonResponse(
                $this->body->uploadPhoto($takenOn, $pose, $file, \is_string($notes) ? $notes : null),
                Response::HTTP_CREATED,
            );
        } catch (InvalidSportException $e) {
            return JsonRequest::error($e, Response::HTTP_BAD_REQUEST);
        }
    }

    #[Route('/api/sport/progress-photos/{id}', name: 'api_sport_photos_update', methods: ['PATCH'])]
    public function updatePhoto(string $id, Request $request): JsonResponse
    {
        try {
            return new JsonResponse($this->body->updatePhoto($id, JsonRequest::body($request)));
        } catch (SportNotFoundException $e) {
            return JsonRequest::error($e, Response::HTTP_NOT_FOUND);
        } catch (InvalidSportException $e) {
            return JsonRequest::error($e, Response::HTTP_BAD_REQUEST);
        }
    }

    #[Route('/api/sport/progress-photos/{id}', name: 'api_sport_photos_delete', methods: ['DELETE'])]
    public function deletePhoto(string $id): JsonResponse
    {
        try {
            $this->body->deletePhoto($id);

            return new JsonResponse(null, Response::HTTP_NO_CONTENT);
        } catch (SportNotFoundException $e) {
            return JsonRequest::error($e, Response::HTTP_NOT_FOUND);
        }
    }

    #[Route('/api/sport/progress-photos/{id}/file', name: 'api_sport_photos_file', methods: ['GET'])]
    public function streamPhoto(string $id): Response
    {
        try {
            return $this->body->streamPhoto($id);
        } catch (SportNotFoundException $e) {
            return JsonRequest::error($e, Response::HTTP_NOT_FOUND);
        }
    }
}
