<?php

declare(strict_types=1);

namespace App\Module\Sport\Repository;

use App\Module\Sport\Domain\Entity\SportRoutineExercise;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<SportRoutineExercise>
 */
class SportRoutineExerciseRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, SportRoutineExercise::class);
    }
}
