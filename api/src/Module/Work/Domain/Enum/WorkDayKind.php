<?php

declare(strict_types=1);

namespace App\Module\Work\Domain\Enum;

enum WorkDayKind: string
{
    case Worked = 'worked';
    case Cp = 'cp';
    case Recup = 'recup';
    case Ferie = 'ferie';

    public function clearsSegments(): bool
    {
        return self::Cp === $this || self::Recup === $this;
    }

    /** CP : toujours sans horaires. Récup : libellé fusionné PDF (heures optionnelles via override). */
    public function isSpecialDayRow(): bool
    {
        return self::Cp === $this || self::Recup === $this;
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
