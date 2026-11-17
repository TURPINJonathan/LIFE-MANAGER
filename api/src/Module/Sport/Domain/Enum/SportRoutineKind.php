<?php

declare(strict_types=1);

namespace App\Module\Sport\Domain\Enum;

enum SportRoutineKind: string
{
    case Strength = 'strength';
    case Other = 'other';
}
