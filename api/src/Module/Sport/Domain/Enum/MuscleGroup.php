<?php

declare(strict_types=1);

namespace App\Module\Sport\Domain\Enum;

enum MuscleGroup: string
{
    case Chest = 'chest';
    case Traps = 'traps';
    case Back = 'back';
    case LowerBack = 'lower_back';
    case Shoulders = 'shoulders';
    case Biceps = 'biceps';
    case Triceps = 'triceps';
    case Forearms = 'forearms';
    case Core = 'core';
    case Obliques = 'obliques';
    case Quads = 'quads';
    case Hamstrings = 'hamstrings';
    case Glutes = 'glutes';
    case Calves = 'calves';
    case FullBody = 'full_body';
    case Cardio = 'cardio';
    case Other = 'other';
}
