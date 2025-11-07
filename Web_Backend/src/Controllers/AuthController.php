<?php

namespace MERS\Controllers;

use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

class AuthController
{
    public function login(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $response->getBody()->write(json_encode([
            'success' => false,
            'message' => 'Authentication service not yet implemented.',
        ]));

        return $response
            ->withStatus(501)
            ->withHeader('Content-Type', 'application/json');
    }

    public function register(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $response->getBody()->write(json_encode([
            'success' => false,
            'message' => 'User registration not yet implemented.',
        ]));

        return $response
            ->withStatus(501)
            ->withHeader('Content-Type', 'application/json');
    }
}
