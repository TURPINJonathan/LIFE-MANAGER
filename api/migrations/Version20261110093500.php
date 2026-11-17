<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261110093500 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Sport: drop exercise equipment; add routine kind (strength|other).';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE sport_exercise DROP COLUMN equipment');
        $this->addSql("ALTER TABLE sport_routine ADD kind VARCHAR(24) DEFAULT 'strength' NOT NULL");
        $this->addSql('ALTER TABLE sport_routine ALTER COLUMN kind DROP DEFAULT');
    }

    public function down(Schema $schema): void
    {
        $this->addSql("ALTER TABLE sport_exercise ADD equipment VARCHAR(24) DEFAULT 'other' NOT NULL");
        $this->addSql('ALTER TABLE sport_exercise ALTER COLUMN equipment DROP DEFAULT');
        $this->addSql('ALTER TABLE sport_routine DROP COLUMN kind');
    }
}
