<?php

namespace MERS\Controllers;

use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

class AlertController
{
    public function getAll(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $response->getBody()->write(json_encode([
            'success' => true,
            'data' => [],
        ]));

        return $response->withHeader('Content-Type', 'application/json');
    }

    public function getById(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $response->getBody()->write(json_encode([
            'success' => false,
            'message' => 'Alert not found.',
        ]));

        return $response
            ->withStatus(404)
            ->withHeader('Content-Type', 'application/json');
    }

    public function create(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $response->getBody()->write(json_encode([
            'success' => false,
            'message' => 'Alert creation not yet implemented.',
        ]));

        return $response
            ->withStatus(501)
            ->withHeader('Content-Type', 'application/json');
    }

    public function acknowledge(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $response->getBody()->write(json_encode([
            'success' => false,
            'message' => 'Alert acknowledgment not yet implemented.',
        ]));

        return $response
            ->withStatus(501)
            ->withHeader('Content-Type', 'application/json');
    }

    public function deactivate(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $response->getBody()->write(json_encode([
            'success' => false,
            'message' => 'Alert deactivation not yet implemented.',
        ]));

        return $response
            ->withStatus(501)
            ->withHeader('Content-Type', 'application/json');
    }
}
