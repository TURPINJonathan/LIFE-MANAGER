<?php

declare(strict_types=1);

namespace App\Module\Sport\Repository;

use App\Module\Security\Domain\Entity\User;
use App\Module\Sport\Domain\Entity\SportProgressPhoto;
use App\Module\Sport\Domain\Enum\ProgressPhotoPose;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;
use Symfony\Component\Uid\Uuid;

/**
 * @extends ServiceEntityRepository<SportProgressPhoto>
 */
class SportProgressPhotoRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, SportProgressPhoto::class);
    }

    public function save(SportProgressPhoto $photo): void
    {
        $this->getEntityManager()->persist($photo);
        $this->getEntityManager()->flush();
    }

    public function remove(SportProgressPhoto $photo): void
    {
        $this->getEntityManager()->remove($photo);
        $this->getEntityManager()->flush();
    }

    public function findOwned(Uuid $id, User $owner): ?SportProgressPhoto
    {
        return $this->findOneBy(['id' => $id, 'owner' => $owner]);
    }

    public function findForOwnerDatePose(User $owner, \DateTimeImmutable $date, ProgressPhotoPose $pose): ?SportProgressPhoto
    {
        return $this->findOneBy(['owner' => $owner, 'takenOn' => $date, 'pose' => $pose]);
    }

    /**
     * @return list<SportProgressPhoto>
     */
    public function listForOwnerBetween(User $owner, \DateTimeImmutable $from, \DateTimeImmutable $to): array
    {
        /** @var list<SportProgressPhoto> $rows */
        $rows = $this->createQueryBuilder('p')
            ->andWhere('p.owner = :owner')
            ->andWhere('p.takenOn >= :from')
            ->andWhere('p.takenOn <= :to')
            ->setParameter('owner', $owner)
            ->setParameter('from', $from)
            ->setParameter('to', $to)
            ->orderBy('p.takenOn', 'DESC')
            ->addOrderBy('p.pose', 'ASC')
            ->getQuery()
            ->getResult();

        return $rows;
    }

    /**
     * @return list<SportProgressPhoto>
     */
    public function listRecent(User $owner, int $limit = 12): array
    {
        /** @var list<SportProgressPhoto> $rows */
        $rows = $this->createQueryBuilder('p')
            ->andWhere('p.owner = :owner')
            ->setParameter('owner', $owner)
            ->orderBy('p.takenOn', 'DESC')
            ->addOrderBy('p.createdAt', 'DESC')
            ->setMaxResults($limit)
            ->getQuery()
            ->getResult();

        return $rows;
    }
}
