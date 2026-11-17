<?php

declare(strict_types=1);

namespace App\Module\Sport\Service;

use App\Module\Security\Contract\Service\ICurrentUserAccessor;
use App\Module\Sport\Domain\Entity\SportRun;
use App\Module\Sport\Domain\Enum\RunType;
use App\Module\Sport\Exception\InvalidSportException;
use App\Module\Sport\Exception\SportNotFoundException;
use App\Module\Sport\Repository\SportRunRepository;
use Symfony\Component\Uid\Uuid;

final class SportRunManager
{
    /** Distances classiques (m) pour records indicatifs. */
    private const PR_DISTANCES = [
        '5k'       => 5000,
        '10k'      => 10_000,
        'half'     => 21_097,
        'marathon' => 42_195,
    ];

    public function __construct(
        private readonly SportRunRepository $runs,
        private readonly ICurrentUserAccessor $users,
    ) {
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function list(string $from, string $to): array
    {
        $owner = $this->users->requireUser();
        $fromDate = SportSupport::parseDate($from, 'from');
        $toDate = SportSupport::parseDate($to, 'to');
        $result = [];
        foreach ($this->runs->listForOwnerBetween($owner, $fromDate, $toDate) as $run) {
            $result[] = $this->serialize($run);
        }

        return $result;
    }

    /**
     * @param array<string, mixed> $data
     *
     * @return array<string, mixed>
     */
    public function create(array $data): array
    {
        $owner = $this->users->requireUser();
        $date = SportSupport::parseDate((string) ($data['ranOn'] ?? ''), 'ranOn');
        $distance = SportSupport::requirePositiveInt($data['distanceMeters'] ?? null, 'distanceMeters');
        $duration = SportSupport::requirePositiveInt($data['durationSeconds'] ?? null, 'durationSeconds');
        $type = RunType::tryFrom((string) ($data['runType'] ?? RunType::Run->value)) ?? RunType::Run;

        $run = new SportRun($owner, $date, $distance, $duration, $type);
        $this->applyOptional($run, $data);
        $this->runs->save($run);

        return $this->serialize($run);
    }

    /**
     * @param array<string, mixed> $data
     *
     * @return array<string, mixed>
     */
    public function update(string $id, array $data): array
    {
        $run = $this->require($id);
        if (isset($data['ranOn'])) {
            $run->setRanOn(SportSupport::parseDate((string) $data['ranOn'], 'ranOn'));
        }
        if (isset($data['distanceMeters'])) {
            $run->setDistanceMeters(SportSupport::requirePositiveInt($data['distanceMeters'], 'distanceMeters'));
        }
        if (isset($data['durationSeconds'])) {
            $run->setDurationSeconds(SportSupport::requirePositiveInt($data['durationSeconds'], 'durationSeconds'));
        }
        if (isset($data['runType'])) {
            $type = RunType::tryFrom((string) $data['runType']);
            if (null === $type) {
                throw new InvalidSportException('Type de course invalide.');
            }
            $run->setRunType($type);
        }
        $this->applyOptional($run, $data);
        $this->runs->save($run);

        return $this->serialize($run);
    }

    public function delete(string $id): void
    {
        $this->runs->remove($this->require($id));
    }

    /**
     * @return array<string, mixed>
     */
    public function personalRecords(): array
    {
        $owner = $this->users->requireUser();
        $best = [];
        foreach (self::PR_DISTANCES as $key => $meters) {
            $best[$key] = null;
        }

        foreach ($this->runs->listAllForOwner($owner) as $run) {
            $distance = $run->getDistanceMeters();
            foreach (self::PR_DISTANCES as $key => $target) {
                // Tolérance ±2 % autour de la distance cible.
                if ($distance < (int) round($target * 0.98) || $distance > (int) round($target * 1.02)) {
                    continue;
                }
                $current = $best[$key];
                if (null === $current || $run->getDurationSeconds() < $current['durationSeconds']) {
                    $best[$key] = $this->serialize($run);
                }
            }
        }

        return $best;
    }

    private function require(string $id): SportRun
    {
        try {
            $uuid = Uuid::fromString($id);
        } catch (\InvalidArgumentException) {
            throw new SportNotFoundException();
        }
        $run = $this->runs->findOwned($uuid, $this->users->requireUser());
        if (null === $run) {
            throw new SportNotFoundException();
        }

        return $run;
    }

    /**
     * @param array<string, mixed> $data
     */
    private function applyOptional(SportRun $run, array $data): void
    {
        if (\array_key_exists('elevationGainMeters', $data)) {
            $run->setElevationGainMeters(SportSupport::optionalPositiveInt($data['elevationGainMeters'], 'elevationGainMeters'));
        }
        if (\array_key_exists('rpe', $data)) {
            $run->setRpe(SportSupport::optionalRpe($data['rpe']));
        }
        if (\array_key_exists('notes', $data)) {
            $notes = $data['notes'];
            $run->setNotes(\is_string($notes) ? $notes : null);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function serialize(SportRun $run): array
    {
        return [
            'id'                   => (string) $run->getId(),
            'ranOn'                => $run->getRanOn()->format('Y-m-d'),
            'distanceMeters'       => $run->getDistanceMeters(),
            'durationSeconds'      => $run->getDurationSeconds(),
            'paceSecondsPerKm'     => $run->paceSecondsPerKm(),
            'runType'              => $run->getRunType()->value,
            'elevationGainMeters'  => $run->getElevationGainMeters(),
            'rpe'                  => $run->getRpe(),
            'notes'                => $run->getNotes(),
            'createdAt'            => $run->getCreatedAt()->format(\DateTimeInterface::ATOM),
        ];
    }
}
