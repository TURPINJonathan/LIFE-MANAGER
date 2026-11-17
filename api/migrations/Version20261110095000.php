<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261110095000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Sport: migrate muscle group legs → quads for finer silhouette zones.';
    }

    public function up(Schema $schema): void
    {
        $this->addSql("UPDATE sport_exercise SET muscle_group = 'quads' WHERE muscle_group = 'legs'");
    }

    public function down(Schema $schema): void
    {
        $this->addSql("UPDATE sport_exercise SET muscle_group = 'legs' WHERE muscle_group = 'quads'");
    }
}
