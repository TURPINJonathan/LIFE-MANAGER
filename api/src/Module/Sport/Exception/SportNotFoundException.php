<?php

declare(strict_types=1);

namespace App\Module\Sport\Exception;

final class SportNotFoundException extends \RuntimeException
{
    public function __construct(string $message = 'Ressource sport introuvable.')
    {
        parent::__construct($message);
    }
}
