<?php

declare(strict_types=1);

namespace App\Module\Sport\Service;

use App\Module\Security\Contract\Service\ICurrentUserAccessor;
use App\Module\Sport\Domain\Entity\SportBodyLog;
use App\Module\Sport\Domain\Entity\SportProgressPhoto;
use App\Module\Sport\Domain\Enum\ProgressPhotoPose;
use App\Module\Sport\Exception\InvalidSportException;
use App\Module\Sport\Exception\SportNotFoundException;
use App\Module\Sport\Repository\SportBodyLogRepository;
use App\Module\Sport\Repository\SportProgressPhotoRepository;
use App\Shared\Upload\LocalUploadStorage;
use Symfony\Component\HttpFoundation\File\UploadedFile;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Uid\Uuid;

final class SportBodyManager
{
    public function __construct(
        private readonly SportBodyLogRepository $logs,
        private readonly SportProgressPhotoRepository $photos,
        private readonly SportProfileManager $profiles,
        private readonly LocalUploadStorage $uploads,
        private readonly ICurrentUserAccessor $users,
    ) {
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function listLogs(string $from, string $to): array
    {
        $owner = $this->users->requireUser();
        $fromDate = SportSupport::parseDate($from, 'from');
        $toDate = SportSupport::parseDate($to, 'to');
        $height = $this->profiles->requireProfile()->getHeightMm();
        $result = [];
        foreach ($this->logs->listForOwnerBetween($owner, $fromDate, $toDate) as $log) {
            $result[] = $this->serializeLog($log, $height);
        }

        return $result;
    }

    /**
     * @param array<string, mixed> $data
     *
     * @return array<string, mixed>
     */
    public function createLog(array $data): array
    {
        $owner = $this->users->requireUser();
        $date = SportSupport::parseDate((string) ($data['loggedOn'] ?? ''), 'loggedOn');
        if (null !== $this->logs->findForOwnerOnDate($owner, $date)) {
            throw new InvalidSportException('Un relevé existe déjà pour cette date. Modifie-le plutôt.');
        }
        $log = new SportBodyLog($owner, $date);
        $this->applyLogFields($log, $data, true);
        $this->logs->save($log);

        return $this->serializeLog($log, $this->profiles->requireProfile()->getHeightMm());
    }

    /**
     * @param array<string, mixed> $data
     *
     * @return array<string, mixed>
     */
    public function updateLog(string $id, array $data): array
    {
        $log = $this->requireLog($id);
        if (isset($data['loggedOn'])) {
            $date = SportSupport::parseDate((string) $data['loggedOn'], 'loggedOn');
            $existing = $this->logs->findForOwnerOnDate($log->getOwner(), $date);
            if (null !== $existing && !$existing->getId()->equals($log->getId())) {
                throw new InvalidSportException('Un relevé existe déjà pour cette date.');
            }
            $log->setLoggedOn($date);
        }
        $this->applyLogFields($log, $data, false);
        $this->logs->save($log);

        return $this->serializeLog($log, $this->profiles->requireProfile()->getHeightMm());
    }

    public function deleteLog(string $id): void
    {
        $this->logs->remove($this->requireLog($id));
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function listPhotos(string $from, string $to): array
    {
        $owner = $this->users->requireUser();
        $fromDate = SportSupport::parseDate($from, 'from');
        $toDate = SportSupport::parseDate($to, 'to');
        $result = [];
        foreach ($this->photos->listForOwnerBetween($owner, $fromDate, $toDate) as $photo) {
            $result[] = $this->serializePhoto($photo);
        }

        return $result;
    }

    /**
     * @return array<string, mixed>
     */
    public function uploadPhoto(string $takenOn, string $poseValue, UploadedFile $file, ?string $notes = null): array
    {
        $owner = $this->users->requireUser();
        $date = SportSupport::parseDate($takenOn, 'takenOn');
        $pose = ProgressPhotoPose::tryFrom($poseValue);
        if (null === $pose) {
            throw new InvalidSportException('Pose photo invalide.');
        }
        $this->uploads->assertImageMime($file);
        $relative = $this->uploads->store($file, 'sport-photos/'.(string) $owner->getId());

        $existing = $this->photos->findForOwnerDatePose($owner, $date, $pose);
        if (null !== $existing) {
            $this->uploads->delete($existing->getImagePath());
            $existing->setImagePath($relative);
            if (null !== $notes) {
                $existing->setNotes($notes);
            }
            $this->photos->save($existing);

            return $this->serializePhoto($existing);
        }

        $photo = new SportProgressPhoto($owner, $date, $pose, $relative);
        if (null !== $notes) {
            $photo->setNotes($notes);
        }
        $this->photos->save($photo);

        return $this->serializePhoto($photo);
    }

    /**
     * @param array<string, mixed> $data
     *
     * @return array<string, mixed>
     */
    public function updatePhoto(string $id, array $data): array
    {
        $photo = $this->requirePhoto($id);
        if (isset($data['takenOn']) || isset($data['pose'])) {
            $date = isset($data['takenOn'])
                ? SportSupport::parseDate((string) $data['takenOn'], 'takenOn')
                : $photo->getTakenOn();
            $pose = $photo->getPose();
            if (isset($data['pose'])) {
                $pose = ProgressPhotoPose::tryFrom((string) $data['pose'])
                    ?? throw new InvalidSportException('Pose photo invalide.');
            }
            $clash = $this->photos->findForOwnerDatePose($photo->getOwner(), $date, $pose);
            if (null !== $clash && !$clash->getId()->equals($photo->getId())) {
                throw new InvalidSportException('Une photo existe déjà pour cette date et cette pose.');
            }
            $photo->setTakenOn($date);
            $photo->setPose($pose);
        }
        if (\array_key_exists('notes', $data)) {
            $notes = $data['notes'];
            $photo->setNotes(\is_string($notes) ? $notes : null);
        }
        $this->photos->save($photo);

        return $this->serializePhoto($photo);
    }

    public function deletePhoto(string $id): void
    {
        $photo = $this->requirePhoto($id);
        $this->uploads->delete($photo->getImagePath());
        $this->photos->remove($photo);
    }

    public function streamPhoto(string $id): Response
    {
        $photo = $this->requirePhoto($id);
        try {
            $response = $this->uploads->createFileResponse($photo->getImagePath());
            $response->headers->set('Cache-Control', 'private, max-age=86400');

            return $response;
        } catch (\InvalidArgumentException) {
            throw new SportNotFoundException();
        }
    }

    private function requireLog(string $id): SportBodyLog
    {
        try {
            $uuid = Uuid::fromString($id);
        } catch (\InvalidArgumentException) {
            throw new SportNotFoundException();
        }
        $log = $this->logs->findOwned($uuid, $this->users->requireUser());
        if (null === $log) {
            throw new SportNotFoundException();
        }

        return $log;
    }

    private function requirePhoto(string $id): SportProgressPhoto
    {
        try {
            $uuid = Uuid::fromString($id);
        } catch (\InvalidArgumentException) {
            throw new SportNotFoundException();
        }
        $photo = $this->photos->findOwned($uuid, $this->users->requireUser());
        if (null === $photo) {
            throw new SportNotFoundException();
        }

        return $photo;
    }

    /**
     * @param array<string, mixed> $data
     */
    private function applyLogFields(SportBodyLog $log, array $data, bool $creating): void
    {
        $fields = [
            'weightGrams'  => 'setWeightGrams',
            'waistMm'      => 'setWaistMm',
            'chestMm'      => 'setChestMm',
            'hipsMm'       => 'setHipsMm',
            'thighLeftMm'  => 'setThighLeftMm',
            'thighRightMm' => 'setThighRightMm',
            'armLeftMm'    => 'setArmLeftMm',
            'armRightMm'   => 'setArmRightMm',
            'neckMm'       => 'setNeckMm',
            'calfMm'       => 'setCalfMm',
            'bodyFatBps'   => 'setBodyFatBps',
        ];
        foreach ($fields as $key => $setter) {
            if ($creating || \array_key_exists($key, $data)) {
                if (!$creating && !\array_key_exists($key, $data)) {
                    continue;
                }
                $value = \array_key_exists($key, $data) ? SportSupport::optionalPositiveInt($data[$key], $key) : null;
                if ($creating && !\array_key_exists($key, $data)) {
                    continue;
                }
                $log->{$setter}($value);
            }
        }
        if ($creating || \array_key_exists('notes', $data)) {
            $notes = $data['notes'] ?? null;
            $log->setNotes(\is_string($notes) ? $notes : null);
        }

        $hasMetric = null !== $log->getWeightGrams()
            || null !== $log->getWaistMm()
            || null !== $log->getChestMm()
            || null !== $log->getHipsMm()
            || null !== $log->getThighLeftMm()
            || null !== $log->getThighRightMm()
            || null !== $log->getArmLeftMm()
            || null !== $log->getArmRightMm()
            || null !== $log->getNeckMm()
            || null !== $log->getCalfMm()
            || null !== $log->getBodyFatBps();
        if (!$hasMetric) {
            throw new InvalidSportException('Indique au moins un poids ou une mensuration.');
        }
        if (null !== $log->getBodyFatBps() && $log->getBodyFatBps() > 10_000) {
            throw new InvalidSportException('Le % de graisse est invalide.');
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeLog(SportBodyLog $log, ?int $heightMm): array
    {
        return [
            'id'           => (string) $log->getId(),
            'loggedOn'     => $log->getLoggedOn()->format('Y-m-d'),
            'weightGrams'  => $log->getWeightGrams(),
            'waistMm'      => $log->getWaistMm(),
            'chestMm'      => $log->getChestMm(),
            'hipsMm'       => $log->getHipsMm(),
            'thighLeftMm'  => $log->getThighLeftMm(),
            'thighRightMm' => $log->getThighRightMm(),
            'armLeftMm'    => $log->getArmLeftMm(),
            'armRightMm'   => $log->getArmRightMm(),
            'neckMm'       => $log->getNeckMm(),
            'calfMm'       => $log->getCalfMm(),
            'bodyFatBps'   => $log->getBodyFatBps(),
            'notes'        => $log->getNotes(),
            'bmi'          => SportSupport::computeBmi($log->getWeightGrams(), $heightMm),
            'createdAt'    => $log->getCreatedAt()->format(\DateTimeInterface::ATOM),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function serializePhoto(SportProgressPhoto $photo): array
    {
        $id = (string) $photo->getId();

        return [
            'id'        => $id,
            'takenOn'   => $photo->getTakenOn()->format('Y-m-d'),
            'pose'      => $photo->getPose()->value,
            'imageUrl'  => '/api/sport/progress-photos/'.$id.'/file',
            'notes'     => $photo->getNotes(),
            'createdAt' => $photo->getCreatedAt()->format(\DateTimeInterface::ATOM),
        ];
    }
}
