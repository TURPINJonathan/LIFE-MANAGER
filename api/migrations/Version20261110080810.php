<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261110080810 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql(<<<'SQL'
            CREATE TABLE sport_body_log (
              id UUID NOT NULL,
              logged_on DATE NOT NULL,
              weight_grams INT DEFAULT NULL,
              waist_mm INT DEFAULT NULL,
              chest_mm INT DEFAULT NULL,
              hips_mm INT DEFAULT NULL,
              thigh_left_mm INT DEFAULT NULL,
              thigh_right_mm INT DEFAULT NULL,
              arm_left_mm INT DEFAULT NULL,
              arm_right_mm INT DEFAULT NULL,
              neck_mm INT DEFAULT NULL,
              calf_mm INT DEFAULT NULL,
              body_fat_bps INT DEFAULT NULL,
              notes TEXT DEFAULT NULL,
              created_at TIMESTAMP(0) WITHOUT TIME ZONE NOT NULL,
              owner_id UUID NOT NULL,
              PRIMARY KEY (id)
            )
        SQL);
        $this->addSql('CREATE UNIQUE INDEX uniq_sport_body_log_owner_date ON sport_body_log (owner_id, logged_on)');
        $this->addSql('CREATE INDEX IDX_3807DAC87E3C61F9 ON sport_body_log (owner_id)');
        $this->addSql(<<<'SQL'
            CREATE TABLE sport_exercise (
              id UUID NOT NULL,
              name VARCHAR(160) NOT NULL,
              muscle_group VARCHAR(24) NOT NULL,
              equipment VARCHAR(24) NOT NULL,
              notes TEXT DEFAULT NULL,
              archived_at TIMESTAMP(0) WITHOUT TIME ZONE DEFAULT NULL,
              created_at TIMESTAMP(0) WITHOUT TIME ZONE NOT NULL,
              owner_id UUID NOT NULL,
              PRIMARY KEY (id)
            )
        SQL);
        $this->addSql('CREATE INDEX idx_sport_exercise_owner ON sport_exercise (owner_id)');
        $this->addSql(<<<'SQL'
            CREATE TABLE sport_profile (
              id UUID NOT NULL,
              height_mm INT DEFAULT NULL,
              target_weight_grams INT DEFAULT NULL,
              notes TEXT DEFAULT NULL,
              created_at TIMESTAMP(0) WITHOUT TIME ZONE NOT NULL,
              updated_at TIMESTAMP(0) WITHOUT TIME ZONE NOT NULL,
              owner_id UUID NOT NULL,
              PRIMARY KEY (id)
            )
        SQL);
        $this->addSql('CREATE UNIQUE INDEX uniq_sport_profile_owner ON sport_profile (owner_id)');
        $this->addSql(<<<'SQL'
            CREATE TABLE sport_progress_photo (
              id UUID NOT NULL,
              taken_on DATE NOT NULL,
              pose VARCHAR(40) NOT NULL,
              image_path VARCHAR(512) NOT NULL,
              notes TEXT DEFAULT NULL,
              created_at TIMESTAMP(0) WITHOUT TIME ZONE NOT NULL,
              owner_id UUID NOT NULL,
              PRIMARY KEY (id)
            )
        SQL);
        $this->addSql('CREATE INDEX idx_sport_photo_owner_date ON sport_progress_photo (owner_id, taken_on)');
        $this->addSql(<<<'SQL'
            CREATE UNIQUE INDEX uniq_sport_photo_owner_date_pose ON sport_progress_photo (owner_id, taken_on, pose)
        SQL);
        $this->addSql('CREATE INDEX IDX_40BEC8107E3C61F9 ON sport_progress_photo (owner_id)');
        $this->addSql(<<<'SQL'
            CREATE TABLE sport_routine (
              id UUID NOT NULL,
              name VARCHAR(160) NOT NULL,
              notes TEXT DEFAULT NULL,
              archived_at TIMESTAMP(0) WITHOUT TIME ZONE DEFAULT NULL,
              created_at TIMESTAMP(0) WITHOUT TIME ZONE NOT NULL,
              owner_id UUID NOT NULL,
              PRIMARY KEY (id)
            )
        SQL);
        $this->addSql('CREATE INDEX idx_sport_routine_owner ON sport_routine (owner_id)');
        $this->addSql(<<<'SQL'
            CREATE TABLE sport_routine_exercise (
              id UUID NOT NULL,
              position INT NOT NULL,
              target_sets INT NOT NULL,
              target_reps INT DEFAULT NULL,
              target_weight_grams INT DEFAULT NULL,
              notes TEXT DEFAULT NULL,
              routine_id UUID NOT NULL,
              exercise_id UUID NOT NULL,
              PRIMARY KEY (id)
            )
        SQL);
        $this->addSql('CREATE INDEX idx_sport_routine_exercise_routine ON sport_routine_exercise (routine_id)');
        $this->addSql('CREATE INDEX IDX_FF7B4DB6E934951A ON sport_routine_exercise (exercise_id)');
        $this->addSql(<<<'SQL'
            CREATE TABLE sport_run (
              id UUID NOT NULL,
              ran_on DATE NOT NULL,
              distance_meters INT NOT NULL,
              duration_seconds INT NOT NULL,
              run_type VARCHAR(16) NOT NULL,
              elevation_gain_meters INT DEFAULT NULL,
              rpe SMALLINT DEFAULT NULL,
              notes TEXT DEFAULT NULL,
              created_at TIMESTAMP(0) WITHOUT TIME ZONE NOT NULL,
              owner_id UUID NOT NULL,
              PRIMARY KEY (id)
            )
        SQL);
        $this->addSql('CREATE INDEX idx_sport_run_owner_date ON sport_run (owner_id, ran_on)');
        $this->addSql('CREATE INDEX IDX_8868CEC17E3C61F9 ON sport_run (owner_id)');
        $this->addSql(<<<'SQL'
            CREATE TABLE sport_set (
              id UUID NOT NULL,
              position INT NOT NULL,
              reps INT NOT NULL,
              weight_grams INT NOT NULL,
              is_warmup BOOLEAN NOT NULL,
              rpe SMALLINT DEFAULT NULL,
              workout_exercise_id UUID NOT NULL,
              PRIMARY KEY (id)
            )
        SQL);
        $this->addSql('CREATE INDEX idx_sport_set_workout_exercise ON sport_set (workout_exercise_id)');
        $this->addSql(<<<'SQL'
            CREATE TABLE sport_workout (
              id UUID NOT NULL,
              performed_on DATE NOT NULL,
              title VARCHAR(160) DEFAULT NULL,
              duration_seconds INT DEFAULT NULL,
              notes TEXT DEFAULT NULL,
              created_at TIMESTAMP(0) WITHOUT TIME ZONE NOT NULL,
              owner_id UUID NOT NULL,
              PRIMARY KEY (id)
            )
        SQL);
        $this->addSql('CREATE INDEX idx_sport_workout_owner_date ON sport_workout (owner_id, performed_on)');
        $this->addSql('CREATE INDEX IDX_C52AB7D87E3C61F9 ON sport_workout (owner_id)');
        $this->addSql(<<<'SQL'
            CREATE TABLE sport_workout_exercise (
              id UUID NOT NULL,
              position INT NOT NULL,
              notes TEXT DEFAULT NULL,
              workout_id UUID NOT NULL,
              exercise_id UUID NOT NULL,
              PRIMARY KEY (id)
            )
        SQL);
        $this->addSql('CREATE INDEX idx_sport_workout_exercise_workout ON sport_workout_exercise (workout_id)');
        $this->addSql('CREATE INDEX IDX_D91E4536E934951A ON sport_workout_exercise (exercise_id)');
        $this->addSql(<<<'SQL'
            ALTER TABLE
              sport_body_log
            ADD
              CONSTRAINT FK_3807DAC87E3C61F9 FOREIGN KEY (owner_id) REFERENCES app_user (id) ON DELETE CASCADE NOT DEFERRABLE
        SQL);
        $this->addSql(<<<'SQL'
            ALTER TABLE
              sport_exercise
            ADD
              CONSTRAINT FK_98782AA67E3C61F9 FOREIGN KEY (owner_id) REFERENCES app_user (id) ON DELETE CASCADE NOT DEFERRABLE
        SQL);
        $this->addSql(<<<'SQL'
            ALTER TABLE
              sport_profile
            ADD
              CONSTRAINT FK_20E2E6A57E3C61F9 FOREIGN KEY (owner_id) REFERENCES app_user (id) ON DELETE CASCADE NOT DEFERRABLE
        SQL);
        $this->addSql(<<<'SQL'
            ALTER TABLE
              sport_progress_photo
            ADD
              CONSTRAINT FK_40BEC8107E3C61F9 FOREIGN KEY (owner_id) REFERENCES app_user (id) ON DELETE CASCADE NOT DEFERRABLE
        SQL);
        $this->addSql(<<<'SQL'
            ALTER TABLE
              sport_routine
            ADD
              CONSTRAINT FK_EA43947C7E3C61F9 FOREIGN KEY (owner_id) REFERENCES app_user (id) ON DELETE CASCADE NOT DEFERRABLE
        SQL);
        $this->addSql(<<<'SQL'
            ALTER TABLE
              sport_routine_exercise
            ADD
              CONSTRAINT FK_FF7B4DB6F27A94C7 FOREIGN KEY (routine_id) REFERENCES sport_routine (id) ON DELETE CASCADE NOT DEFERRABLE
        SQL);
        $this->addSql(<<<'SQL'
            ALTER TABLE
              sport_routine_exercise
            ADD
              CONSTRAINT FK_FF7B4DB6E934951A FOREIGN KEY (exercise_id) REFERENCES sport_exercise (id) ON DELETE RESTRICT NOT DEFERRABLE
        SQL);
        $this->addSql(<<<'SQL'
            ALTER TABLE
              sport_run
            ADD
              CONSTRAINT FK_8868CEC17E3C61F9 FOREIGN KEY (owner_id) REFERENCES app_user (id) ON DELETE CASCADE NOT DEFERRABLE
        SQL);
        $this->addSql(<<<'SQL'
            ALTER TABLE
              sport_set
            ADD
              CONSTRAINT FK_3E0A4FDDE435DB6B FOREIGN KEY (workout_exercise_id) REFERENCES sport_workout_exercise (id) ON DELETE CASCADE NOT DEFERRABLE
        SQL);
        $this->addSql(<<<'SQL'
            ALTER TABLE
              sport_workout
            ADD
              CONSTRAINT FK_C52AB7D87E3C61F9 FOREIGN KEY (owner_id) REFERENCES app_user (id) ON DELETE CASCADE NOT DEFERRABLE
        SQL);
        $this->addSql(<<<'SQL'
            ALTER TABLE
              sport_workout_exercise
            ADD
              CONSTRAINT FK_D91E4536A6CCCFC9 FOREIGN KEY (workout_id) REFERENCES sport_workout (id) ON DELETE CASCADE NOT DEFERRABLE
        SQL);
        $this->addSql(<<<'SQL'
            ALTER TABLE
              sport_workout_exercise
            ADD
              CONSTRAINT FK_D91E4536E934951A FOREIGN KEY (exercise_id) REFERENCES sport_exercise (id) ON DELETE RESTRICT NOT DEFERRABLE
        SQL);
        $this->addSql('ALTER INDEX idx_category_favorite_merchant RENAME TO IDX_64C19C1A4849017');
        $this->addSql('ALTER INDEX idx_category_merchant_category RENAME TO IDX_C3D1A19A12469DE2');
        $this->addSql('ALTER INDEX idx_category_merchant_merchant RENAME TO IDX_C3D1A19A6796D554');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE sport_body_log DROP CONSTRAINT FK_3807DAC87E3C61F9');
        $this->addSql('ALTER TABLE sport_exercise DROP CONSTRAINT FK_98782AA67E3C61F9');
        $this->addSql('ALTER TABLE sport_profile DROP CONSTRAINT FK_20E2E6A57E3C61F9');
        $this->addSql('ALTER TABLE sport_progress_photo DROP CONSTRAINT FK_40BEC8107E3C61F9');
        $this->addSql('ALTER TABLE sport_routine DROP CONSTRAINT FK_EA43947C7E3C61F9');
        $this->addSql('ALTER TABLE sport_routine_exercise DROP CONSTRAINT FK_FF7B4DB6F27A94C7');
        $this->addSql('ALTER TABLE sport_routine_exercise DROP CONSTRAINT FK_FF7B4DB6E934951A');
        $this->addSql('ALTER TABLE sport_run DROP CONSTRAINT FK_8868CEC17E3C61F9');
        $this->addSql('ALTER TABLE sport_set DROP CONSTRAINT FK_3E0A4FDDE435DB6B');
        $this->addSql('ALTER TABLE sport_workout DROP CONSTRAINT FK_C52AB7D87E3C61F9');
        $this->addSql('ALTER TABLE sport_workout_exercise DROP CONSTRAINT FK_D91E4536A6CCCFC9');
        $this->addSql('ALTER TABLE sport_workout_exercise DROP CONSTRAINT FK_D91E4536E934951A');
        $this->addSql('DROP TABLE sport_body_log');
        $this->addSql('DROP TABLE sport_exercise');
        $this->addSql('DROP TABLE sport_profile');
        $this->addSql('DROP TABLE sport_progress_photo');
        $this->addSql('DROP TABLE sport_routine');
        $this->addSql('DROP TABLE sport_routine_exercise');
        $this->addSql('DROP TABLE sport_run');
        $this->addSql('DROP TABLE sport_set');
        $this->addSql('DROP TABLE sport_workout');
        $this->addSql('DROP TABLE sport_workout_exercise');
        $this->addSql('ALTER INDEX idx_64c19c1a4849017 RENAME TO idx_category_favorite_merchant');
        $this->addSql('ALTER INDEX idx_c3d1a19a6796d554 RENAME TO idx_category_merchant_merchant');
        $this->addSql('ALTER INDEX idx_c3d1a19a12469de2 RENAME TO idx_category_merchant_category');
    }
}
