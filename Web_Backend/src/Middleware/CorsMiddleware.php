<?php

namespace MERS\Middleware;

use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\MiddlewareInterface;
use Psr\Http\Server\RequestHandlerInterface;

class CorsMiddleware implements MiddlewareInterface
{
    /** @inheritDoc */
    public function process(ServerRequestInterface $request, RequestHandlerInterface $handler): ResponseInterface
    {
        $response = $handler->handle($request);

        $headers = [
            'Access-Control-Allow-Origin' => $request->getHeaderLine('Origin') ?: '*',
            'Access-Control-Allow-Methods' => 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
            'Access-Control-Allow-Headers' => 'Content-Type, Authorization, X-Requested-With',
            'Access-Control-Allow-Credentials' => 'true'
        ];

        foreach ($headers as $name => $value) {
            $response = $response->withHeader($name, $value);
        }

        if (strtoupper($request->getMethod()) === 'OPTIONS') {
            return $response->withStatus(204);
        }

        return $response;
    }
}
