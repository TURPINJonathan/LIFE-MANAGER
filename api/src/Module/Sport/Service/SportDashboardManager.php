<?php

declare(strict_types=1);

namespace App\Module\Sport\Service;

use App\Module\Security\Contract\Service\ICurrentUserAccessor;
use App\Module\Sport\Repository\SportBodyLogRepository;
use App\Module\Sport\Repository\SportProgressPhotoRepository;
use App\Module\Sport\Repository\SportRunRepository;
use App\Module\Sport\Repository\SportWorkoutRepository;

final class SportDashboardManager
{
    public function __construct(
        private readonly SportProfileManager $profiles,
        private readonly SportBodyLogRepository $bodyLogs,
        private readonly SportProgressPhotoRepository $photos,
        private readonly SportRunRepository $runs,
        private readonly SportRunManager $runManager,
        private readonly SportWorkoutRepository $workouts,
        private readonly SportBodyManager $body,
        private readonly ICurrentUserAccessor $users,
    ) {
    }

    /**
     * @return array<string, mixed>
     */
    public function dashboard(string $yearMonth, string $weightSpan = '90d'): array
    {
        [$from, $to] = SportSupport::monthBounds($yearMonth);
        $owner = $this->users->requireUser();
        $profile = $this->profiles->getOrCreate();
        $heightMm = isset($profile['heightMm']) && \is_int($profile['heightMm'])
            ? $profile['heightMm']
            : null;

        $bodyRows = $this->bodyLogs->listForOwnerBetween($owner, $from, $to);

        $span = 'all' === $weightSpan ? 'all' : '90d';
        // Courbe : 90 j glissants ou tous les relevés, jusqu’à la fin du mois navigué.
        $seriesFrom = 'all' === $span
            ? new \DateTimeImmutable('1970-01-01')
            : $to->modify('-89 days');
        $seriesRows = $this->bodyLogs->listForOwnerBetween($owner, $seriesFrom, $to);
        $weightSeries = [];
        foreach (array_reverse($seriesRows) as $log) {
            if (null === $log->getWeightGrams()) {
                continue;
            }
            $weightSeries[] = [
                'date'        => $log->getLoggedOn()->format('Y-m-d'),
                'weightGrams' => $log->getWeightGrams(),
                'bmi'         => SportSupport::computeBmi($log->getWeightGrams(), $heightMm),
            ];
        }

        $latest = $this->bodyLogs->findLatestWithWeight($owner, $to);
        $previous = null;
        if (null !== $latest) {
            $prevDay = $latest->getLoggedOn()->modify('-1 day');
            $previous = $this->bodyLogs->findLatestWithWeight($owner, $prevDay);
        }
        $deltaGrams = null;
        if (null !== $latest?->getWeightGrams() && null !== $previous?->getWeightGrams()) {
            $deltaGrams = $latest->getWeightGrams() - $previous->getWeightGrams();
        }

        $runRows = $this->runs->listForOwnerBetween($owner, $from, $to);
        $runDistance = 0;
        $runDuration = 0;
        foreach ($runRows as $run) {
            $runDistance += $run->getDistanceMeters();
            $runDuration += $run->getDurationSeconds();
        }

        $workoutRows = $this->workouts->listForOwnerBetween($owner, $from, $to);
        $volumeGrams = 0;
        foreach ($workoutRows as $workout) {
            $volumeGrams += $workout->volumeGrams();
        }

        $activity = [];
        foreach ($bodyRows as $log) {
            if (null === $log->getWeightGrams()) {
                continue;
            }
            $activity[] = [
                'kind'  => 'body',
                'date'  => $log->getLoggedOn()->format('Y-m-d'),
                'label' => 'Poids',
                'id'    => (string) $log->getId(),
            ];
        }
        foreach ($runRows as $run) {
            $activity[] = [
                'kind'  => 'run',
                'date'  => $run->getRanOn()->format('Y-m-d'),
                'label' => 'Course',
                'id'    => (string) $run->getId(),
            ];
        }
        foreach ($workoutRows as $workout) {
            $activity[] = [
                'kind'  => 'workout',
                'date'  => $workout->getPerformedOn()->format('Y-m-d'),
                'label' => $workout->getTitle() ?? 'Musculation',
                'id'    => (string) $workout->getId(),
            ];
        }
        usort($activity, static fn (array $a, array $b): int => strcmp($b['date'], $a['date']));
        $activity = \array_slice($activity, 0, 20);

        $recentPhotos = [];
        foreach ($this->photos->listRecent($owner, 12) as $photo) {
            $recentPhotos[] = $this->body->serializePhoto($photo);
        }

        return [
            'yearMonth' => $yearMonth,
            'profile'   => $profile,
            'body'      => [
                'latestWeightGrams' => $latest?->getWeightGrams(),
                'deltaGrams'        => $deltaGrams,
                'logCount'          => \count($bodyRows),
                'weightSpan'        => $span,
                'weightSeries'      => $weightSeries,
            ],
            'running' => [
                'sessionCount'     => \count($runRows),
                'distanceMeters'   => $runDistance,
                'durationSeconds'  => $runDuration,
                'personalRecords'  => $this->runManager->personalRecords(),
            ],
            'strength' => [
                'sessionCount' => \count($workoutRows),
                'volumeGrams'  => $volumeGrams,
            ],
            'recentPhotos' => $recentPhotos,
            'activity'     => $activity,
        ];
    }
}
