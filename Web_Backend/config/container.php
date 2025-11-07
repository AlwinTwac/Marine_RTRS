<?php

use Psr\Container\ContainerInterface;
use Psr\Log\LoggerInterface;
use Monolog\Logger;
use Monolog\Handler\StreamHandler;
use MERS\Config\Database;
use MERS\Services\DashboardService;
use MERS\Services\IncidentService;
use MERS\Controllers\DashboardController;
use MERS\Controllers\IncidentController;
use function DI\autowire;

return [
    'settings' => function (): array {
        return require __DIR__ . '/settings.php';
    },

    PDO::class => function (ContainerInterface $c): PDO {
        $db = $c->get('settings')['db'];

        $dsn = sprintf(
            'mysql:host=%s;port=%d;dbname=%s;charset=%s',
            $db['host'],
            $db['port'],
            $db['database'],
            $db['charset']
        );

        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ];

        return new PDO($dsn, $db['username'], $db['password'], $options);
    },

    Database::class => function (ContainerInterface $c): Database {
        return new Database($c->get(PDO::class));
    },

    LoggerInterface::class => function (ContainerInterface $c): LoggerInterface {
        $settings = $c->get('settings');
        $app = $settings['app'];

        $logger = new Logger($app['name']);
        $logDir = __DIR__ . '/../storage/logs';
        if (!is_dir($logDir)) {
            mkdir($logDir, 0775, true);
        }

        $logger->pushHandler(new StreamHandler($logDir . '/app.log', Logger::INFO));

        return $logger;
    },

    DashboardService::class => autowire(),
    IncidentService::class => autowire(),

    DashboardController::class => autowire(),
    IncidentController::class => autowire(),
];
