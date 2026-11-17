<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261110100000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Sport: exercise muscle_group → muscle_groups JSON (multi-select).';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE sport_exercise ADD muscle_groups JSON DEFAULT NULL');
        $this->addSql(<<<'SQL'
            UPDATE sport_exercise
            SET muscle_groups = json_build_array(muscle_group)
        SQL);
        $this->addSql('ALTER TABLE sport_exercise ALTER COLUMN muscle_groups SET NOT NULL');
        $this->addSql('ALTER TABLE sport_exercise DROP COLUMN muscle_group');
    }

    public function down(Schema $schema): void
    {
        $this->addSql("ALTER TABLE sport_exercise ADD muscle_group VARCHAR(24) DEFAULT 'other' NOT NULL");
        $this->addSql(<<<'SQL'
            UPDATE sport_exercise
            SET muscle_group = COALESCE(muscle_groups->>0, 'other')
        SQL);
        $this->addSql('ALTER TABLE sport_exercise ALTER COLUMN muscle_group DROP DEFAULT');
        $this->addSql('ALTER TABLE sport_exercise DROP COLUMN muscle_groups');
    }
}
