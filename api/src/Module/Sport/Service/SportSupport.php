<?php

declare(strict_types=1);

namespace App\Module\Sport\Service;

use App\Module\Sport\Exception\InvalidSportException;

final class SportSupport
{
    public static function parseDate(string $value, string $field = 'date'): \DateTimeImmutable
    {
        $value = trim($value);
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
            throw new InvalidSportException(\sprintf('Le champ "%s" doit être une date YYYY-MM-DD.', $field));
        }
        $date = \DateTimeImmutable::createFromFormat('!Y-m-d', $value);
        if (false === $date) {
            throw new InvalidSportException(\sprintf('Date "%s" invalide.', $field));
        }

        return $date;
    }

    /**
     * @return array{0: \DateTimeImmutable, 1: \DateTimeImmutable}
     */
    public static function monthBounds(string $yearMonth): array
    {
        if (!preg_match('/^\d{4}-\d{2}$/', $yearMonth)) {
            throw new InvalidSportException('Le mois doit être au format YYYY-MM.');
        }
        $from = \DateTimeImmutable::createFromFormat('!Y-m-d', $yearMonth.'-01');
        if (false === $from) {
            throw new InvalidSportException('Mois invalide.');
        }
        $to = $from->modify('last day of this month');

        return [$from, $to];
    }

    public static function optionalPositiveInt(mixed $value, string $field): ?int
    {
        if (null === $value) {
            return null;
        }
        if (!\is_int($value) || $value < 0) {
            throw new InvalidSportException(\sprintf('Le champ "%s" doit être un entier ≥ 0.', $field));
        }

        return $value;
    }

    public static function requirePositiveInt(mixed $value, string $field, int $min = 1): int
    {
        if (!\is_int($value) || $value < $min) {
            throw new InvalidSportException(\sprintf('Le champ "%s" doit être un entier ≥ %d.', $field, $min));
        }

        return $value;
    }

    public static function optionalRpe(mixed $value): ?int
    {
        if (null === $value) {
            return null;
        }
        if (!\is_int($value) || $value < 1 || $value > 10) {
            throw new InvalidSportException('Le RPE doit être un entier entre 1 et 10.');
        }

        return $value;
    }

    /** BMI = kg / m² (null si données manquantes). */
    public static function computeBmi(?int $weightGrams, ?int $heightMm): ?float
    {
        if (null === $weightGrams || null === $heightMm || $heightMm <= 0 || $weightGrams <= 0) {
            return null;
        }
        $kg = $weightGrams / 1000;
        $m = $heightMm / 1000;

        return round($kg / ($m * $m), 1);
    }
}
