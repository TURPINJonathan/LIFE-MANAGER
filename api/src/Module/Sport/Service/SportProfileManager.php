<?php

declare(strict_types=1);

namespace App\Module\Sport\Service;

use App\Module\Security\Contract\Service\ICurrentUserAccessor;
use App\Module\Sport\Domain\Entity\SportProfile;
use App\Module\Sport\Exception\InvalidSportException;
use App\Module\Sport\Repository\SportBodyLogRepository;
use App\Module\Sport\Repository\SportProfileRepository;

final class SportProfileManager
{
    public function __construct(
        private readonly SportProfileRepository $profiles,
        private readonly SportBodyLogRepository $bodyLogs,
        private readonly ICurrentUserAccessor $users,
    ) {
    }

    /**
     * @return array<string, mixed>
     */
    public function getOrCreate(): array
    {
        return $this->serialize($this->requireProfile());
    }

    /**
     * @param array<string, mixed> $data
     *
     * @return array<string, mixed>
     */
    public function update(array $data): array
    {
        $profile = $this->requireProfile();

        if (\array_key_exists('heightMm', $data)) {
            $height = SportSupport::optionalPositiveInt($data['heightMm'], 'heightMm');
            if (null !== $height && ($height < 500 || $height > 2500)) {
                throw new InvalidSportException('La taille doit être entre 500 et 2500 mm.');
            }
            $profile->setHeightMm($height);
        }
        if (\array_key_exists('targetWeightGrams', $data)) {
            $target = SportSupport::optionalPositiveInt($data['targetWeightGrams'], 'targetWeightGrams');
            if (null !== $target && ($target < 20_000 || $target > 400_000)) {
                throw new InvalidSportException('Le poids cible doit être entre 20 et 400 kg.');
            }
            $profile->setTargetWeightGrams($target);
        }
        if (\array_key_exists('notes', $data)) {
            $notes = $data['notes'];
            if (null !== $notes && !\is_string($notes)) {
                throw new InvalidSportException('Le champ "notes" doit être une chaîne.');
            }
            $profile->setNotes(\is_string($notes) ? $notes : null);
        }

        $this->profiles->save($profile);

        return $this->serialize($profile);
    }

    public function requireProfile(): SportProfile
    {
        $owner = $this->users->requireUser();
        $profile = $this->profiles->findForOwner($owner);
        if (null === $profile) {
            $profile = new SportProfile($owner);
            $this->profiles->save($profile);
        }

        return $profile;
    }

    /**
     * @return array<string, mixed>
     */
    private function serialize(SportProfile $profile): array
    {
        $latest = $this->bodyLogs->findLatestWithWeight($profile->getOwner());
        $weight = $latest?->getWeightGrams();

        return [
            'id'                 => (string) $profile->getId(),
            'heightMm'           => $profile->getHeightMm(),
            'targetWeightGrams'  => $profile->getTargetWeightGrams(),
            'notes'              => $profile->getNotes(),
            'latestWeightGrams'  => $weight,
            'bmi'                => SportSupport::computeBmi($weight, $profile->getHeightMm()),
            'createdAt'          => $profile->getCreatedAt()->format(\DateTimeInterface::ATOM),
            'updatedAt'          => $profile->getUpdatedAt()->format(\DateTimeInterface::ATOM),
        ];
    }
}
