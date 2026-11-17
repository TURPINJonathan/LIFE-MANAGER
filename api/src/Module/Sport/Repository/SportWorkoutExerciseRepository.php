<?php

declare(strict_types=1);

namespace App\Module\Sport\Repository;

use App\Module\Security\Domain\Entity\User;
use App\Module\Sport\Domain\Entity\SportExercise;
use App\Module\Sport\Domain\Entity\SportWorkoutExercise;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<SportWorkoutExercise>
 */
class SportWorkoutExerciseRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, SportWorkoutExercise::class);
    }

    /**
     * Dernière occurrence d’un exercice (pour suggestions poids/reps).
     */
    public function findLatestForExercise(SportExercise $exercise, User $owner): ?SportWorkoutExercise
    {
        /** @var SportWorkoutExercise|null $row */
        $row = $this->createQueryBuilder('we')
            ->innerJoin('we.workout', 'w')
            ->andWhere('we.exercise = :exercise')
            ->andWhere('w.owner = :owner')
            ->setParameter('exercise', $exercise)
            ->setParameter('owner', $owner)
            ->orderBy('w.performedOn', 'DESC')
            ->addOrderBy('w.createdAt', 'DESC')
            ->setMaxResults(1)
            ->getQuery()
            ->getOneOrNullResult();

        return $row;
    }
}
