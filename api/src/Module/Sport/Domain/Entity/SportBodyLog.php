<?php

declare(strict_types=1);

namespace App\Module\Sport\Domain\Entity;

use App\Module\Security\Domain\Entity\User;
use App\Module\Sport\Repository\SportBodyLogRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Types\UuidType;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: SportBodyLogRepository::class)]
#[ORM\Table(name: 'sport_body_log')]
#[ORM\UniqueConstraint(name: 'uniq_sport_body_log_owner_date', columns: ['owner_id', 'logged_on'])]
#[ORM\Index(name: 'idx_sport_body_log_owner_date', columns: ['owner_id', 'logged_on'])]
class SportBodyLog
{
    #[ORM\Id]
    #[ORM\Column(type: UuidType::NAME, unique: true)]
    private Uuid $id;

    #[ORM\ManyToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(name: 'owner_id', referencedColumnName: 'id', nullable: false, onDelete: 'CASCADE')]
    private User $owner;

    #[ORM\Column(type: Types::DATE_IMMUTABLE)]
    private \DateTimeImmutable $loggedOn;

    /** Poids en grammes (optionnel si uniquement mensurations). */
    #[ORM\Column(type: Types::INTEGER, nullable: true)]
    private ?int $weightGrams = null;

    #[ORM\Column(type: Types::INTEGER, nullable: true)]
    private ?int $waistMm = null;

    #[ORM\Column(type: Types::INTEGER, nullable: true)]
    private ?int $chestMm = null;

    #[ORM\Column(type: Types::INTEGER, nullable: true)]
    private ?int $hipsMm = null;

    #[ORM\Column(type: Types::INTEGER, nullable: true)]
    private ?int $thighLeftMm = null;

    #[ORM\Column(type: Types::INTEGER, nullable: true)]
    private ?int $thighRightMm = null;

    #[ORM\Column(type: Types::INTEGER, nullable: true)]
    private ?int $armLeftMm = null;

    #[ORM\Column(type: Types::INTEGER, nullable: true)]
    private ?int $armRightMm = null;

    #[ORM\Column(type: Types::INTEGER, nullable: true)]
    private ?int $neckMm = null;

    #[ORM\Column(type: Types::INTEGER, nullable: true)]
    private ?int $calfMm = null;

    /** % graisse corporelle en basis points (ex. 1850 = 18,50 %). */
    #[ORM\Column(type: Types::INTEGER, nullable: true)]
    private ?int $bodyFatBps = null;

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $notes = null;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $createdAt;

    public function __construct(User $owner, \DateTimeImmutable $loggedOn)
    {
        $this->id = Uuid::v7();
        $this->owner = $owner;
        $this->loggedOn = $loggedOn;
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

    public function getLoggedOn(): \DateTimeImmutable
    {
        return $this->loggedOn;
    }

    public function setLoggedOn(\DateTimeImmutable $loggedOn): void
    {
        $this->loggedOn = $loggedOn;
    }

    public function getWeightGrams(): ?int
    {
        return $this->weightGrams;
    }

    public function setWeightGrams(?int $weightGrams): void
    {
        $this->weightGrams = $weightGrams;
    }

    public function getWaistMm(): ?int
    {
        return $this->waistMm;
    }

    public function setWaistMm(?int $waistMm): void
    {
        $this->waistMm = $waistMm;
    }

    public function getChestMm(): ?int
    {
        return $this->chestMm;
    }

    public function setChestMm(?int $chestMm): void
    {
        $this->chestMm = $chestMm;
    }

    public function getHipsMm(): ?int
    {
        return $this->hipsMm;
    }

    public function setHipsMm(?int $hipsMm): void
    {
        $this->hipsMm = $hipsMm;
    }

    public function getThighLeftMm(): ?int
    {
        return $this->thighLeftMm;
    }

    public function setThighLeftMm(?int $thighLeftMm): void
    {
        $this->thighLeftMm = $thighLeftMm;
    }

    public function getThighRightMm(): ?int
    {
        return $this->thighRightMm;
    }

    public function setThighRightMm(?int $thighRightMm): void
    {
        $this->thighRightMm = $thighRightMm;
    }

    public function getArmLeftMm(): ?int
    {
        return $this->armLeftMm;
    }

    public function setArmLeftMm(?int $armLeftMm): void
    {
        $this->armLeftMm = $armLeftMm;
    }

    public function getArmRightMm(): ?int
    {
        return $this->armRightMm;
    }

    public function setArmRightMm(?int $armRightMm): void
    {
        $this->armRightMm = $armRightMm;
    }

    public function getNeckMm(): ?int
    {
        return $this->neckMm;
    }

    public function setNeckMm(?int $neckMm): void
    {
        $this->neckMm = $neckMm;
    }

    public function getCalfMm(): ?int
    {
        return $this->calfMm;
    }

    public function setCalfMm(?int $calfMm): void
    {
        $this->calfMm = $calfMm;
    }

    public function getBodyFatBps(): ?int
    {
        return $this->bodyFatBps;
    }

    public function setBodyFatBps(?int $bodyFatBps): void
    {
        $this->bodyFatBps = $bodyFatBps;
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
