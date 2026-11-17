<?php

declare(strict_types=1);

namespace App\Module\Sport\Exception;

final class InvalidSportException extends \RuntimeException
{
    public function __construct(string $message)
    {
        parent::__construct($message);
    }
}
