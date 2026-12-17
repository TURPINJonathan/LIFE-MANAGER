<?php

declare(strict_types=1);

namespace App\Module\Work\Domain\Enum;

enum WorkDayKind: string
{
    case Worked = 'worked';
    case Cp = 'cp';
    case Recup = 'recup';
    case Ferie = 'ferie';

    /** Journée entière CP / récup (sans créneaux mixtes). */
    public function clearsSegments(): bool
    {
        return self::Cp === $this || self::Recup === $this;
    }

    /** Ligne PDF fusionnée : CP / récup journée entière. */
    public function isSpecialDayRow(): bool
    {
        return self::Cp === $this || self::Recup === $this;
    }

    public function isAbsence(): bool
    {
        return self::Worked !== $this;
    }

    /** Libellé court (calendrier / cellule PDF mixte). */
    public function shortLabel(): ?string
    {
        return match ($this) {
            self::Cp => 'CP',
            self::Recup => 'Récup',
            self::Ferie => 'Férié',
            self::Worked => null,
        };
    }

    public function allowsDurationMinutes(): bool
    {
        return self::Recup === $this;
    }

    public function pdfLabel(): ?string
    {
        return match ($this) {
            self::Cp => '🏖 CP',
            self::Recup => '🔁 Récupération',
            self::Ferie => '📅 Férié',
            self::Worked => null,
        };
    }
}
