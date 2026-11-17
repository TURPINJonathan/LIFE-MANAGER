<?php

declare(strict_types=1);

namespace App\Module\Sport\Controller;

use App\Module\Sport\Exception\InvalidSportException;
use App\Module\Sport\Service\SportProfileManager;
use App\Shared\Http\JsonRequest;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final class SportProfileController extends AbstractController
{
    public function __construct(private readonly SportProfileManager $profiles)
    {
    }

    #[Route('/api/sport/profile', name: 'api_sport_profile_get', methods: ['GET'])]
    public function get(): JsonResponse
    {
        return new JsonResponse($this->profiles->getOrCreate());
    }

    #[Route('/api/sport/profile', name: 'api_sport_profile_update', methods: ['PATCH'])]
    public function update(Request $request): JsonResponse
    {
        try {
            return new JsonResponse($this->profiles->update(JsonRequest::body($request)));
        } catch (InvalidSportException $e) {
            return JsonRequest::error($e, Response::HTTP_BAD_REQUEST);
        }
    }
}
