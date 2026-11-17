<?php

declare(strict_types=1);

namespace App\Module\Sport\Repository;

use App\Module\Security\Domain\Entity\User;
use App\Module\Sport\Domain\Entity\SportBodyLog;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;
use Symfony\Component\Uid\Uuid;

/**
 * @extends ServiceEntityRepository<SportBodyLog>
 */
class SportBodyLogRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, SportBodyLog::class);
    }

    public function save(SportBodyLog $log): void
    {
        $this->getEntityManager()->persist($log);
        $this->getEntityManager()->flush();
    }

    public function remove(SportBodyLog $log): void
    {
        $this->getEntityManager()->remove($log);
        $this->getEntityManager()->flush();
    }

    public function findOwned(Uuid $id, User $owner): ?SportBodyLog
    {
        return $this->findOneBy(['id' => $id, 'owner' => $owner]);
    }

    public function findForOwnerOnDate(User $owner, \DateTimeImmutable $date): ?SportBodyLog
    {
        return $this->findOneBy(['owner' => $owner, 'loggedOn' => $date]);
    }

    /**
     * @return list<SportBodyLog>
     */
    public function listForOwnerBetween(User $owner, \DateTimeImmutable $from, \DateTimeImmutable $to): array
    {
        /** @var list<SportBodyLog> $rows */
        $rows = $this->createQueryBuilder('l')
            ->andWhere('l.owner = :owner')
            ->andWhere('l.loggedOn >= :from')
            ->andWhere('l.loggedOn <= :to')
            ->setParameter('owner', $owner)
            ->setParameter('from', $from)
            ->setParameter('to', $to)
            ->orderBy('l.loggedOn', 'DESC')
            ->getQuery()
            ->getResult();

        return $rows;
    }

    public function findLatestWithWeight(User $owner, ?\DateTimeImmutable $onOrBefore = null): ?SportBodyLog
    {
        $qb = $this->createQueryBuilder('l')
            ->andWhere('l.owner = :owner')
            ->andWhere('l.weightGrams IS NOT NULL')
            ->setParameter('owner', $owner)
            ->orderBy('l.loggedOn', 'DESC')
            ->setMaxResults(1);

        if (null !== $onOrBefore) {
            $qb->andWhere('l.loggedOn <= :before')->setParameter('before', $onOrBefore);
        }

        /** @var SportBodyLog|null $row */
        $row = $qb->getQuery()->getOneOrNullResult();

        return $row;
    }
}
