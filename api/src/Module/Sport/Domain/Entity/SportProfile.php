<?php

declare(strict_types=1);

namespace App\Module\Sport\Domain\Entity;

use App\Module\Security\Domain\Entity\User;
use App\Module\Sport\Repository\SportProfileRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Types\UuidType;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: SportProfileRepository::class)]
#[ORM\Table(name: 'sport_profile')]
#[ORM\UniqueConstraint(name: 'uniq_sport_profile_owner', columns: ['owner_id'])]
class SportProfile
{
    #[ORM\Id]
    #[ORM\Column(type: UuidType::NAME, unique: true)]
    private Uuid $id;

    #[ORM\ManyToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(name: 'owner_id', referencedColumnName: 'id', nullable: false, onDelete: 'CASCADE')]
    private User $owner;

    /** Taille en millimètres. */
    #[ORM\Column(type: Types::INTEGER, nullable: true)]
    private ?int $heightMm = null;

    /** Poids cible en grammes. */
    #[ORM\Column(type: Types::INTEGER, nullable: true)]
    private ?int $targetWeightGrams = null;

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $notes = null;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $createdAt;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $updatedAt;

    public function __construct(User $owner)
    {
        $this->id = Uuid::v7();
        $this->owner = $owner;
        $this->createdAt = new \DateTimeImmutable();
        $this->updatedAt = $this->createdAt;
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getOwner(): User
    {
        return $this->owner;
    }

    public function getHeightMm(): ?int
    {
        return $this->heightMm;
    }

    public function setHeightMm(?int $heightMm): void
    {
        $this->heightMm = $heightMm;
        $this->touch();
    }

    public function getTargetWeightGrams(): ?int
    {
        return $this->targetWeightGrams;
    }

    public function setTargetWeightGrams(?int $targetWeightGrams): void
    {
        $this->targetWeightGrams = $targetWeightGrams;
        $this->touch();
    }

    public function getNotes(): ?string
    {
        return $this->notes;
    }

    public function setNotes(?string $notes): void
    {
        $this->notes = null !== $notes && '' !== trim($notes) ? trim($notes) : null;
        $this->touch();
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function getUpdatedAt(): \DateTimeImmutable
    {
        return $this->updatedAt;
    }

    private function touch(): void
    {
        $this->updatedAt = new \DateTimeImmutable();
    }
}
