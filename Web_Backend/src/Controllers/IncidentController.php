<?php

namespace MERS\Controllers;

use MERS\Services\IncidentService;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

class IncidentController
{
    public function __construct(private readonly IncidentService $incidentService)
    {
    }

    public function getAll(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $queryParams = $request->getQueryParams();

        $filters = [
            'status' => $queryParams['status'] ?? null,
            'severity' => $queryParams['severity'] ?? null,
            'incident_type' => $queryParams['incident_type'] ?? null,
        ];

        $incidents = $this->incidentService->getAll($filters);

        $response->getBody()->write(json_encode([
            'success' => true,
            'data' => $incidents,
        ]));

        return $response->withHeader('Content-Type', 'application/json');
    }

    public function getById(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $incidentId = (int) $args['id'];
        $incident = $this->incidentService->getById($incidentId);

        if ($incident === null) {
            $response->getBody()->write(json_encode([
                'success' => false,
                'message' => 'Incident not found',
            ]));

            return $response
                ->withStatus(404)
                ->withHeader('Content-Type', 'application/json');
        }

        $response->getBody()->write(json_encode([
            'success' => true,
            'data' => $incident,
        ]));

        return $response->withHeader('Content-Type', 'application/json');
    }

    public function getRecent(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $limit = isset($args['limit']) ? (int) $args['limit'] : 10;
        $incidents = $this->incidentService->getRecent($limit);

        $response->getBody()->write(json_encode([
            'success' => true,
            'data' => $incidents,
        ]));

        return $response->withHeader('Content-Type', 'application/json');
    }
}
