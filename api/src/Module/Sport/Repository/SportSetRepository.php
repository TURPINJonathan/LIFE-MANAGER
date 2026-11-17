<?php

declare(strict_types=1);

namespace App\Module\Sport\Repository;

use App\Module\Sport\Domain\Entity\SportSet;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<SportSet>
 */
class SportSetRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, SportSet::class);
    }
}
