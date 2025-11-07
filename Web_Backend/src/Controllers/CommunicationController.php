<?php

namespace MERS\Controllers;

use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

class CommunicationController
{
    public function getAll(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $response->getBody()->write(json_encode([
            'success' => true,
            'data' => [],
        ]));

        return $response->withHeader('Content-Type', 'application/json');
    }

    public function send(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $response->getBody()->write(json_encode([
            'success' => false,
            'message' => 'Messaging service not yet implemented.',
        ]));

        return $response
            ->withStatus(501)
            ->withHeader('Content-Type', 'application/json');
    }

    public function markAsRead(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $response->getBody()->write(json_encode([
            'success' => false,
            'message' => 'Mark as read not yet implemented.',
        ]));

        return $response
            ->withStatus(501)
            ->withHeader('Content-Type', 'application/json');
    }
}
