<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261217120000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Work segments: optional kind (worked|cp|recup|ferie) for mixed days.';
    }

    public function up(Schema $schema): void
    {
        $this->addSql("ALTER TABLE work_time_segment ADD kind VARCHAR(16) DEFAULT 'worked' NOT NULL");
        $this->addSql("ALTER TABLE work_plan_segment ADD kind VARCHAR(16) DEFAULT 'worked' NOT NULL");
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE work_time_segment DROP kind');
        $this->addSql('ALTER TABLE work_plan_segment DROP kind');
    }
}
