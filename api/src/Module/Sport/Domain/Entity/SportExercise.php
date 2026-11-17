<?php

declare(strict_types=1);

namespace App\Module\Sport\Domain\Entity;

use App\Module\Security\Domain\Entity\User;
use App\Module\Sport\Domain\Enum\MuscleGroup;
use App\Module\Sport\Repository\SportExerciseRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Types\UuidType;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: SportExerciseRepository::class)]
#[ORM\Table(name: 'sport_exercise')]
#[ORM\Index(name: 'idx_sport_exercise_owner', columns: ['owner_id'])]
class SportExercise
{
    #[ORM\Id]
    #[ORM\Column(type: UuidType::NAME, unique: true)]
    private Uuid $id;

    #[ORM\ManyToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(name: 'owner_id', referencedColumnName: 'id', nullable: false, onDelete: 'CASCADE')]
    private User $owner;

    #[ORM\Column(length: 160)]
    private string $name;

    /** @var list<string> */
    #[ORM\Column(type: Types::JSON)]
    private array $muscleGroups;

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $notes = null;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $archivedAt = null;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $createdAt;

    /**
     * @param list<MuscleGroup> $muscleGroups
     */
    public function __construct(
        User $owner,
        string $name,
        array $muscleGroups = [MuscleGroup::Other],
    ) {
        $this->id = Uuid::v7();
        $this->owner = $owner;
        $this->name = trim($name);
        $this->setMuscleGroups($muscleGroups);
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

    public function getName(): string
    {
        return $this->name;
    }

    public function setName(string $name): void
    {
        $this->name = trim($name);
    }

    /**
     * @return list<MuscleGroup>
     */
    public function getMuscleGroups(): array
    {
        $groups = [];
        foreach ($this->muscleGroups as $value) {
            $group = MuscleGroup::tryFrom((string) $value);
            if (null !== $group) {
                $groups[] = $group;
            }
        }

        return $groups;
    }

    /**
     * @param list<MuscleGroup> $muscleGroups
     */
    public function setMuscleGroups(array $muscleGroups): void
    {
        $values = [];
        foreach ($muscleGroups as $group) {
            $values[] = $group->value;
        }
        $this->muscleGroups = array_values(array_unique($values));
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
}
