<?php
declare(strict_types=1);

use DI\ContainerBuilder;
use Slim\Factory\AppFactory;
use Slim\Middleware\ErrorMiddleware;
use MERS\Middleware\CorsMiddleware;
use MERS\Middleware\AuthMiddleware;
use MERS\Middleware\RateLimitMiddleware;
use MERS\Config\Database;
use MERS\Config\Logger;
use Dotenv\Dotenv;

require __DIR__ . '/../vendor/autoload.php';

// Load environment variables
$dotenv = Dotenv::createImmutable(__DIR__ . '/..');
$dotenv->load();

// Create Container
$containerBuilder = new ContainerBuilder();
$containerBuilder->addDefinitions(__DIR__ . '/../config/container.php');
$container = $containerBuilder->build();

// Set container to create App with on AppFactory
AppFactory::setContainer($container);

// Create App
$app = AppFactory::create();

// Body parsing middleware
$app->addBodyParsingMiddleware();

// Add Routing Middleware
$app->addRoutingMiddleware();

// Add CORS Middleware
$app->add(new CorsMiddleware());

// Add Rate Limiting Middleware
$app->add(new RateLimitMiddleware($container));

// Add Authentication Middleware (for protected routes)
$authMiddleware = new AuthMiddleware($container);

// Add Error Middleware
$errorMiddleware = $app->addErrorMiddleware(
    $_ENV['APP_DEBUG'] === 'true',
    true,
    true
);

// Set Error Handler
$errorHandler = $errorMiddleware->getDefaultErrorHandler();
$errorHandler->forceContentType('application/json');

// API Routes
$app->group('/api/v1', function ($group) use ($authMiddleware) {
    
    // Public routes (no authentication required)
    $group->post('/auth/login', \MERS\Controllers\AuthController::class . ':login');
    $group->post('/auth/register', \MERS\Controllers\AuthController::class . ':register');
    $group->get('/health', \MERS\Controllers\HealthController::class . ':check');
    
    // Protected routes (authentication required)
    $group->group('', function ($protectedGroup) {
        
        // Vessel routes (specific routes must come before variable routes)
        $protectedGroup->get('/vessels', \MERS\Controllers\VesselController::class . ':getAll');
        $protectedGroup->get('/vessels/types', \MERS\Controllers\VesselController::class . ':getTypes');
        $protectedGroup->post('/vessels', \MERS\Controllers\VesselController::class . ':create');
        $protectedGroup->get('/vessels/{id}', \MERS\Controllers\VesselController::class . ':getById');
        $protectedGroup->put('/vessels/{id}', \MERS\Controllers\VesselController::class . ':update');
        $protectedGroup->delete('/vessels/{id}', \MERS\Controllers\VesselController::class . ':delete');
        
        // Incident routes
        $protectedGroup->get('/incidents', \MERS\Controllers\IncidentController::class . ':getAll');
        $protectedGroup->get('/incidents/{id}', \MERS\Controllers\IncidentController::class . ':getById');
        $protectedGroup->get('/incidents/recent/{limit}', \MERS\Controllers\IncidentController::class . ':getRecent');
        
        // Alert routes
        $protectedGroup->get('/alerts', \MERS\Controllers\AlertController::class . ':getAll');
        $protectedGroup->get('/alerts/{id}', \MERS\Controllers\AlertController::class . ':getById');
        $protectedGroup->post('/alerts', \MERS\Controllers\AlertController::class . ':create');
        $protectedGroup->patch('/alerts/{id}/acknowledge', \MERS\Controllers\AlertController::class . ':acknowledge');
        $protectedGroup->delete('/alerts/{id}', \MERS\Controllers\AlertController::class . ':deactivate');
        
        // Communication routes
        $protectedGroup->get('/communications', \MERS\Controllers\CommunicationController::class . ':getAll');
        $protectedGroup->post('/communications', \MERS\Controllers\CommunicationController::class . ':send');
        $protectedGroup->patch('/communications/{id}/read', \MERS\Controllers\CommunicationController::class . ':markAsRead');
        
        // Safety tips routes
        $protectedGroup->get('/safety-tips', \MERS\Controllers\SafetyController::class . ':getTips');
        $protectedGroup->get('/safety-tips/category/{category}', \MERS\Controllers\SafetyController::class . ':getTipsByCategory');
        $protectedGroup->post('/safety-tips', \MERS\Controllers\SafetyController::class . ':create');
        
        // Dashboard routes
        $protectedGroup->get('/dashboard/stats', \MERS\Controllers\DashboardController::class . ':getStats');
        $protectedGroup->get('/dashboard/map-data', \MERS\Controllers\DashboardController::class . ':getMapData');
        
        // Geofence routes
        $protectedGroup->get('/geofences', \MERS\Controllers\GeofenceController::class . ':getAll');
        $protectedGroup->post('/geofences', \MERS\Controllers\GeofenceController::class . ':create');
        $protectedGroup->put('/geofences/{id}', \MERS\Controllers\GeofenceController::class . ':update');
        $protectedGroup->delete('/geofences/{id}', \MERS\Controllers\GeofenceController::class . ':delete');
        
        // User management routes
        $protectedGroup->get('/users', \MERS\Controllers\UserController::class . ':getAll');
        $protectedGroup->get('/users/{id}', \MERS\Controllers\UserController::class . ':getById');
        $protectedGroup->put('/users/{id}', \MERS\Controllers\UserController::class . ':update');
        
        // System configuration routes
        $protectedGroup->get('/config', \MERS\Controllers\ConfigController::class . ':getAll');
        $protectedGroup->put('/config/{key}', \MERS\Controllers\ConfigController::class . ':update');
        
    })->add($authMiddleware);
});

// WebSocket endpoint for real-time updates
$app->get('/ws', \MERS\Controllers\WebSocketController::class . ':handle');

// Serve static files for web interface
$app->get('/[{path:.*}]', function ($request, $response, $args) {
    $path = $args['path'] ?? 'index.html';
    $file = __DIR__ . '/../public/web/' . $path;
    
    if (file_exists($file) && is_file($file)) {
        $response->getBody()->write(file_get_contents($file));
        return $response->withHeader('Content-Type', mime_content_type($file));
    }
    
    // Fallback to index.html for SPA routing
    $indexFile = __DIR__ . '/../public/web/index.html';
    if (file_exists($indexFile)) {
        $response->getBody()->write(file_get_contents($indexFile));
        return $response->withHeader('Content-Type', 'text/html');
    }
    
    return $response->withStatus(404);
});

$app->run();
