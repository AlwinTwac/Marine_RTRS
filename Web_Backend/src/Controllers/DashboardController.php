<?php

namespace MERS\Controllers;

use MERS\Services\DashboardService;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

class DashboardController
{
    public function __construct(private readonly DashboardService $dashboardService)
    {
    }

    public function getStats(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $data = $this->dashboardService->getStats();
        $payload = [
            'success' => true,
            'data' => $data,
        ];

        $response->getBody()->write(json_encode($payload));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function getMapData(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $data = $this->dashboardService->getMapData();
        $payload = [
            'success' => true,
            'data' => $data,
        ];

        $response->getBody()->write(json_encode($payload));
        return $response
            ->withHeader('Content-Type', 'application/json');
    }
}
