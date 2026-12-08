<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261203170000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Forecast lines: optional merchant when a scheduled day is set.';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE forecast_line ADD merchant_id UUID DEFAULT NULL');
        $this->addSql('CREATE INDEX idx_forecast_line_merchant ON forecast_line (merchant_id)');
        $this->addSql('ALTER TABLE forecast_line ADD CONSTRAINT fk_forecast_line_merchant FOREIGN KEY (merchant_id) REFERENCES merchant (id) ON DELETE SET NULL NOT DEFERRABLE INITIALLY IMMEDIATE');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE forecast_line DROP CONSTRAINT fk_forecast_line_merchant');
        $this->addSql('DROP INDEX idx_forecast_line_merchant');
        $this->addSql('ALTER TABLE forecast_line DROP merchant_id');
    }
}
