<?php

if (getenv('APP_ENV') === 'production' || ! is_dir(__DIR__ . '/../vendor/laravel/boost')) {
    exit(0);
}

passthru(escapeshellarg(PHP_BINARY) . ' artisan boost:update --ansi', $exitCode);

exit($exitCode);
