<?php

declare(strict_types=1);

namespace App\Module\Sport\Domain\Enum;

enum ProgressPhotoPose: string
{
    case Front = 'front';
    case LeftProfile = 'left_profile';
    case LeftProfileArmsRaised = 'left_profile_arms_raised';
    case RightProfile = 'right_profile';
    case RightProfileArmsRaised = 'right_profile_arms_raised';
    case Back = 'back';
}
