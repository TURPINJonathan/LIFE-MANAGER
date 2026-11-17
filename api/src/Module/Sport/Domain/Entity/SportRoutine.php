<?php

declare(strict_types=1);

namespace App\Module\Sport\Domain\Entity;

use App\Module\Security\Domain\Entity\User;
use App\Module\Sport\Domain\Enum\SportRoutineKind;
use App\Module\Sport\Repository\SportRoutineRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Types\UuidType;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: SportRoutineRepository::class)]
#[ORM\Table(name: 'sport_routine')]
#[ORM\Index(name: 'idx_sport_routine_owner', columns: ['owner_id'])]
class SportRoutine
{
    #[ORM\Id]
    #[ORM\Column(type: UuidType::NAME, unique: true)]
    private Uuid $id;

    #[ORM\ManyToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(name: 'owner_id', referencedColumnName: 'id', nullable: false, onDelete: 'CASCADE')]
    private User $owner;

    #[ORM\Column(length: 160)]
    private string $name;

    #[ORM\Column(length: 24, enumType: SportRoutineKind::class)]
    private SportRoutineKind $kind;

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $notes = null;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $archivedAt = null;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $createdAt;

    /** @var Collection<int, SportRoutineExercise> */
    #[ORM\OneToMany(targetEntity: SportRoutineExercise::class, mappedBy: 'routine', cascade: ['persist', 'remove'], orphanRemoval: true)]
    #[ORM\OrderBy(['position' => 'ASC'])]
    private Collection $exercises;

    public function __construct(User $owner, string $name, SportRoutineKind $kind = SportRoutineKind::Strength)
    {
        $this->id = Uuid::v7();
        $this->owner = $owner;
        $this->name = trim($name);
        $this->kind = $kind;
        $this->createdAt = new \DateTimeImmutable();
        $this->exercises = new ArrayCollection();
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getOwner(): User
    {
        return $this->owner;
    }

    public function getName(): string
    {
        return $this->name;
    }

    public function setName(string $name): void
    {
        $this->name = trim($name);
    }

    public function getKind(): SportRoutineKind
    {
        return $this->kind;
    }

    public function setKind(SportRoutineKind $kind): void
    {
        $this->kind = $kind;
    }

    public function getNotes(): ?string
    {
        return $this->notes;
    }

    public function setNotes(?string $notes): void
    {
        $this->notes = null !== $notes && '' !== trim($notes) ? trim($notes) : null;
    }

    public function getArchivedAt(): ?\DateTimeImmutable
    {
        return $this->archivedAt;
    }

    public function archive(): void
    {
        $this->archivedAt = new \DateTimeImmutable();
    }

    public function isArchived(): bool
    {
        return null !== $this->archivedAt;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    /**
     * @return Collection<int, SportRoutineExercise>
     */
    public function getExercises(): Collection
    {
        return $this->exercises;
    }

    public function addExercise(SportRoutineExercise $exercise): void
    {
        if (!$this->exercises->contains($exercise)) {
            $this->exercises->add($exercise);
        }
    }

    public function clearExercises(): void
    {
        $this->exercises->clear();
    }
}
