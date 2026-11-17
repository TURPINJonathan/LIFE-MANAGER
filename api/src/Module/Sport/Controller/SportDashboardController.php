<?php

declare(strict_types=1);

namespace App\Module\Sport\Controller;

use App\Module\Sport\Exception\InvalidSportException;
use App\Module\Sport\Service\SportDashboardManager;
use App\Shared\Http\JsonRequest;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final class SportDashboardController extends AbstractController
{
    public function __construct(private readonly SportDashboardManager $dashboard)
    {
    }

    #[Route('/api/sport-stats/dashboard', name: 'api_sport_stats_dashboard', methods: ['GET'])]
    public function dashboard(Request $request): JsonResponse
    {
        $yearMonth = (string) $request->query->get('yearMonth', (new \DateTimeImmutable('today'))->format('Y-m'));
        $weightSpan = (string) $request->query->get('weightSpan', '90d');
        try {
            return new JsonResponse($this->dashboard->dashboard($yearMonth, $weightSpan));
        } catch (InvalidSportException $e) {
            return JsonRequest::error($e, Response::HTTP_BAD_REQUEST);
        }
    }
}
