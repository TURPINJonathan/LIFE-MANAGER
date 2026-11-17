<?php

declare(strict_types=1);

namespace App\Module\Sport\Repository;

use App\Module\Security\Domain\Entity\User;
use App\Module\Sport\Domain\Entity\SportProfile;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<SportProfile>
 */
class SportProfileRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, SportProfile::class);
    }

    public function save(SportProfile $profile): void
    {
        $this->getEntityManager()->persist($profile);
        $this->getEntityManager()->flush();
    }

    public function findForOwner(User $owner): ?SportProfile
    {
        return $this->findOneBy(['owner' => $owner]);
    }
}
