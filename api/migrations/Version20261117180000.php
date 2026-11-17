<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261117180000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Work: optional planned_minutes_override for récup duration on plan entries.';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE work_plan_entry ADD planned_minutes_override INT DEFAULT NULL');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE work_plan_entry DROP COLUMN planned_minutes_override');
    }
}
