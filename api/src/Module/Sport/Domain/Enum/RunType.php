<?php

declare(strict_types=1);

namespace App\Module\Sport\Domain\Enum;

enum RunType: string
{
    case Jog = 'jog';
    case Run = 'run';
    case Trail = 'trail';
    case Race = 'race';
}
