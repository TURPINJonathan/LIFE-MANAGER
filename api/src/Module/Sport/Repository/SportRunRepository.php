<?php

declare(strict_types=1);

namespace App\Module\Sport\Repository;

use App\Module\Security\Domain\Entity\User;
use App\Module\Sport\Domain\Entity\SportRun;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;
use Symfony\Component\Uid\Uuid;

/**
 * @extends ServiceEntityRepository<SportRun>
 */
class SportRunRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, SportRun::class);
    }

    public function save(SportRun $run): void
    {
        $this->getEntityManager()->persist($run);
        $this->getEntityManager()->flush();
    }

    public function remove(SportRun $run): void
    {
        $this->getEntityManager()->remove($run);
        $this->getEntityManager()->flush();
    }

    public function findOwned(Uuid $id, User $owner): ?SportRun
    {
        return $this->findOneBy(['id' => $id, 'owner' => $owner]);
    }

    /**
     * @return list<SportRun>
     */
    public function listForOwnerBetween(User $owner, \DateTimeImmutable $from, \DateTimeImmutable $to): array
    {
        /** @var list<SportRun> $rows */
        $rows = $this->createQueryBuilder('r')
            ->andWhere('r.owner = :owner')
            ->andWhere('r.ranOn >= :from')
            ->andWhere('r.ranOn <= :to')
            ->setParameter('owner', $owner)
            ->setParameter('from', $from)
            ->setParameter('to', $to)
            ->orderBy('r.ranOn', 'DESC')
            ->addOrderBy('r.createdAt', 'DESC')
            ->getQuery()
            ->getResult();

        return $rows;
    }

    /**
     * @return list<SportRun>
     */
    public function listAllForOwner(User $owner): array
    {
        /** @var list<SportRun> $rows */
        $rows = $this->createQueryBuilder('r')
            ->andWhere('r.owner = :owner')
            ->setParameter('owner', $owner)
            ->orderBy('r.ranOn', 'DESC')
            ->getQuery()
            ->getResult();

        return $rows;
    }
}
