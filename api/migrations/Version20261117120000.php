<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261117120000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Work: day_kind on time entries and plan entries (worked/cp/recup/ferie).';
    }

    public function up(Schema $schema): void
    {
        $this->addSql("ALTER TABLE work_time_entry ADD day_kind VARCHAR(16) DEFAULT 'worked' NOT NULL");
        $this->addSql("ALTER TABLE work_plan_entry ADD day_kind VARCHAR(16) DEFAULT 'worked' NOT NULL");
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE work_time_entry DROP COLUMN day_kind');
        $this->addSql('ALTER TABLE work_plan_entry DROP COLUMN day_kind');
    }
}
