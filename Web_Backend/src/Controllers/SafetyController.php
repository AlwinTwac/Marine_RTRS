<?php

namespace MERS\Controllers;

use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

class SafetyController
{
    public function getTips(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $response->getBody()->write(json_encode([
            'success' => true,
            'data' => [],
        ]));

        return $response->withHeader('Content-Type', 'application/json');
    }

    public function getTipsByCategory(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $response->getBody()->write(json_encode([
            'success' => true,
            'data' => [],
        ]));

        return $response->withHeader('Content-Type', 'application/json');
    }

    public function create(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $response->getBody()->write(json_encode([
            'success' => false,
            'message' => 'Safety tip creation not yet implemented.',
        ]));

        return $response
            ->withStatus(501)
            ->withHeader('Content-Type', 'application/json');
    }
}
