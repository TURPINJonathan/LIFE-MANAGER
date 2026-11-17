<?php

declare(strict_types=1);

namespace App\Module\Sport\Repository;

use App\Module\Security\Domain\Entity\User;
use App\Module\Sport\Domain\Entity\SportWorkout;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;
use Symfony\Component\Uid\Uuid;

/**
 * @extends ServiceEntityRepository<SportWorkout>
 */
class SportWorkoutRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, SportWorkout::class);
    }

    public function save(SportWorkout $workout): void
    {
        $this->getEntityManager()->persist($workout);
        $this->getEntityManager()->flush();
    }

    public function remove(SportWorkout $workout): void
    {
        $this->getEntityManager()->remove($workout);
        $this->getEntityManager()->flush();
    }

    public function findOwned(Uuid $id, User $owner): ?SportWorkout
    {
        return $this->findOneBy(['id' => $id, 'owner' => $owner]);
    }

    /**
     * @return list<SportWorkout>
     */
    public function listForOwnerBetween(User $owner, \DateTimeImmutable $from, \DateTimeImmutable $to): array
    {
        /** @var list<SportWorkout> $rows */
        $rows = $this->createQueryBuilder('w')
            ->andWhere('w.owner = :owner')
            ->andWhere('w.performedOn >= :from')
            ->andWhere('w.performedOn <= :to')
            ->setParameter('owner', $owner)
            ->setParameter('from', $from)
            ->setParameter('to', $to)
            ->orderBy('w.performedOn', 'DESC')
            ->addOrderBy('w.createdAt', 'DESC')
            ->getQuery()
            ->getResult();

        return $rows;
    }
}
