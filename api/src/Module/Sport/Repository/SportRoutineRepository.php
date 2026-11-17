<?php

declare(strict_types=1);

namespace App\Module\Sport\Repository;

use App\Module\Security\Domain\Entity\User;
use App\Module\Sport\Domain\Entity\SportRoutine;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;
use Symfony\Component\Uid\Uuid;

/**
 * @extends ServiceEntityRepository<SportRoutine>
 */
class SportRoutineRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, SportRoutine::class);
    }

    public function save(SportRoutine $routine): void
    {
        $this->getEntityManager()->persist($routine);
        $this->getEntityManager()->flush();
    }

    public function findOwned(Uuid $id, User $owner): ?SportRoutine
    {
        return $this->findOneBy(['id' => $id, 'owner' => $owner]);
    }

    /**
     * @return list<SportRoutine>
     */
    public function listForOwner(User $owner, bool $includeArchived = false): array
    {
        $qb = $this->createQueryBuilder('r')
            ->andWhere('r.owner = :owner')
            ->setParameter('owner', $owner)
            ->orderBy('r.name', 'ASC');

        if (!$includeArchived) {
            $qb->andWhere('r.archivedAt IS NULL');
        }

        /** @var list<SportRoutine> $rows */
        $rows = $qb->getQuery()->getResult();

        return $rows;
    }
}
