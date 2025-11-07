<?php

namespace MERS\Controllers;

use MERS\Services\VesselService;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

class VesselController
{
    public function __construct(private readonly VesselService $vesselService)
    {
    }

    public function getAll(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $queryParams = $request->getQueryParams();

        $filters = [
            'vessel_type' => $queryParams['vessel_type'] ?? null,
            'is_active' => isset($queryParams['is_active']) ? filter_var($queryParams['is_active'], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE) : null,
        ];

        $vessels = $this->vesselService->getVessels($filters);

        $response->getBody()->write(json_encode([
            'success' => true,
            'data' => $vessels,
        ]));

        return $response->withHeader('Content-Type', 'application/json');
    }

    public function getById(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $vesselId = (int) $args['id'];
        $vessel = $this->vesselService->getVesselById($vesselId);

        if ($vessel === null) {
            $response->getBody()->write(json_encode([
                'success' => false,
                'message' => 'Vessel not found',
            ]));

            return $response
                ->withStatus(404)
                ->withHeader('Content-Type', 'application/json');
        }

        $response->getBody()->write(json_encode([
            'success' => true,
            'data' => $vessel,
        ]));

        return $response->withHeader('Content-Type', 'application/json');
    }

    public function create(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $data = $request->getParsedBody();

        // Validate required fields
        $requiredFields = ['vessel_name', 'imo_number', 'vessel_type', 'captain_name'];
        $missingFields = [];

        foreach ($requiredFields as $field) {
            if (empty($data[$field])) {
                $missingFields[] = $field;
            }
        }

        if (!empty($missingFields)) {
            $response->getBody()->write(json_encode([
                'success' => false,
                'message' => 'Missing required fields: ' . implode(', ', $missingFields),
                'errors' => $missingFields
            ]));

            return $response
                ->withStatus(400)
                ->withHeader('Content-Type', 'application/json');
        }

        // Validate IMO number format (7 digits)
        if (!preg_match('/^\d{7}$/', $data['imo_number'])) {
            $response->getBody()->write(json_encode([
                'success' => false,
                'message' => 'IMO number must be exactly 7 digits',
            ]));

            return $response
                ->withStatus(400)
                ->withHeader('Content-Type', 'application/json');
        }

        try {
            $vesselData = [
                'vessel_name' => trim($data['vessel_name']),
                'imo_number' => $data['imo_number'],
                'vessel_type' => $data['vessel_type'],
                'captain_name' => trim($data['captain_name']),
                'contact_number' => $data['contact_number'] ?? null,
                'email' => $data['email'] ?? null,
                'length' => isset($data['length']) ? (float)$data['length'] : null,
                'width' => isset($data['width']) ? (float)$data['width'] : null,
                'draft' => isset($data['draft']) ? (float)$data['draft'] : null,
                'gross_tonnage' => isset($data['gross_tonnage']) ? (int)$data['gross_tonnage'] : null,
                'flag_state' => $data['flag_state'] ?? null,
                'port_of_registry' => $data['port_of_registry'] ?? null,
                'is_active' => isset($data['is_active']) ? (bool)$data['is_active'] : true,
            ];

            $vesselId = $this->vesselService->createVessel($vesselData);

            $response->getBody()->write(json_encode([
                'success' => true,
                'message' => 'Vessel created successfully',
                'data' => ['vessel_id' => $vesselId]
            ]));

            return $response
                ->withStatus(201)
                ->withHeader('Content-Type', 'application/json');

        } catch (\Exception $e) {
            $response->getBody()->write(json_encode([
                'success' => false,
                'message' => 'Failed to create vessel: ' . $e->getMessage(),
            ]));

            return $response
                ->withStatus(500)
                ->withHeader('Content-Type', 'application/json');
        }
    }

    public function update(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $vesselId = (int) $args['id'];
        $data = $request->getParsedBody();

        try {
            $updateData = [];
            
            // Only update provided fields
            $allowedFields = [
                'vessel_name', 'vessel_type', 'captain_name', 'contact_number', 
                'email', 'length', 'width', 'draft', 'gross_tonnage', 
                'flag_state', 'port_of_registry', 'is_active'
            ];

            foreach ($allowedFields as $field) {
                if (isset($data[$field])) {
                    $updateData[$field] = $data[$field];
                }
            }

            if (empty($updateData)) {
                $response->getBody()->write(json_encode([
                    'success' => false,
                    'message' => 'No valid fields provided for update',
                ]));

                return $response
                    ->withStatus(400)
                    ->withHeader('Content-Type', 'application/json');
            }

            $success = $this->vesselService->updateVessel($vesselId, $updateData);

            if (!$success) {
                $response->getBody()->write(json_encode([
                    'success' => false,
                    'message' => 'Vessel not found or update failed',
                ]));

                return $response
                    ->withStatus(404)
                    ->withHeader('Content-Type', 'application/json');
            }

            $response->getBody()->write(json_encode([
                'success' => true,
                'message' => 'Vessel updated successfully',
            ]));

            return $response->withHeader('Content-Type', 'application/json');

        } catch (\Exception $e) {
            $response->getBody()->write(json_encode([
                'success' => false,
                'message' => 'Failed to update vessel: ' . $e->getMessage(),
            ]));

            return $response
                ->withStatus(500)
                ->withHeader('Content-Type', 'application/json');
        }
    }

    public function delete(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $vesselId = (int) $args['id'];

        try {
            $success = $this->vesselService->deleteVessel($vesselId);

            if (!$success) {
                $response->getBody()->write(json_encode([
                    'success' => false,
                    'message' => 'Vessel not found or deletion failed',
                ]));

                return $response
                    ->withStatus(404)
                    ->withHeader('Content-Type', 'application/json');
            }

            $response->getBody()->write(json_encode([
                'success' => true,
                'message' => 'Vessel deleted successfully',
            ]));

            return $response->withHeader('Content-Type', 'application/json');

        } catch (\Exception $e) {
            $response->getBody()->write(json_encode([
                'success' => false,
                'message' => 'Failed to delete vessel: ' . $e->getMessage(),
            ]));

            return $response
                ->withStatus(500)
                ->withHeader('Content-Type', 'application/json');
        }
    }

    public function getTypes(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $types = $this->vesselService->getVesselTypes();

        $response->getBody()->write(json_encode([
            'success' => true,
            'data' => $types,
        ]));

        return $response->withHeader('Content-Type', 'application/json');
    }
}
