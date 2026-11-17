<?php

declare(strict_types=1);

namespace App\Module\Sport\Domain\Entity;

use App\Module\Security\Domain\Entity\User;
use App\Module\Sport\Domain\Enum\ProgressPhotoPose;
use App\Module\Sport\Repository\SportProgressPhotoRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Types\UuidType;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: SportProgressPhotoRepository::class)]
#[ORM\Table(name: 'sport_progress_photo')]
#[ORM\UniqueConstraint(name: 'uniq_sport_photo_owner_date_pose', columns: ['owner_id', 'taken_on', 'pose'])]
#[ORM\Index(name: 'idx_sport_photo_owner_date', columns: ['owner_id', 'taken_on'])]
class SportProgressPhoto
{
    #[ORM\Id]
    #[ORM\Column(type: UuidType::NAME, unique: true)]
    private Uuid $id;

    #[ORM\ManyToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(name: 'owner_id', referencedColumnName: 'id', nullable: false, onDelete: 'CASCADE')]
    private User $owner;

    #[ORM\Column(type: Types::DATE_IMMUTABLE)]
    private \DateTimeImmutable $takenOn;

    #[ORM\Column(length: 40, enumType: ProgressPhotoPose::class)]
    private ProgressPhotoPose $pose;

    #[ORM\Column(length: 512)]
    private string $imagePath;

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $notes = null;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $createdAt;

    public function __construct(
        User $owner,
        \DateTimeImmutable $takenOn,
        ProgressPhotoPose $pose,
        string $imagePath,
    ) {
        $this->id = Uuid::v7();
        $this->owner = $owner;
        $this->takenOn = $takenOn;
        $this->pose = $pose;
        $this->imagePath = $imagePath;
        $this->createdAt = new \DateTimeImmutable();
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getOwner(): User
    {
        return $this->owner;
    }

    public function getTakenOn(): \DateTimeImmutable
    {
        return $this->takenOn;
    }

    public function setTakenOn(\DateTimeImmutable $takenOn): void
    {
        $this->takenOn = $takenOn;
    }

    public function getPose(): ProgressPhotoPose
    {
        return $this->pose;
    }

    public function setPose(ProgressPhotoPose $pose): void
    {
        $this->pose = $pose;
    }

    public function getImagePath(): string
    {
        return $this->imagePath;
    }

    public function setImagePath(string $imagePath): void
    {
        $this->imagePath = $imagePath;
    }

    public function getNotes(): ?string
    {
        return $this->notes;
    }

    public function setNotes(?string $notes): void
    {
        $this->notes = null !== $notes && '' !== trim($notes) ? trim($notes) : null;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }
}
