<?php

namespace MERS\Services;

use MERS\Config\Database;

class VesselService
{
    public function __construct(private readonly Database $database)
    {
    }

    public function getVessels(array $filters = []): array
    {
        $db = $this->database->getConnection();

        $conditions = [];
        $params = [];

        if (!empty($filters['vessel_type'])) {
            $conditions[] = 'vessel_type = :vessel_type';
            $params[':vessel_type'] = $filters['vessel_type'];
        }

        if (array_key_exists('is_active', $filters) && $filters['is_active'] !== null) {
            $conditions[] = 'is_active = :is_active';
            $params[':is_active'] = $filters['is_active'] ? 1 : 0;
        }

        $where = $conditions ? 'WHERE ' . implode(' AND ', $conditions) : '';

        $sql = "SELECT vessel_id, imo_number, vessel_name, call_sign, mmsi, vessel_type, flag_state,
                       gross_tonnage, length, beam, draft, owner_company, captain_name, emergency_contact,
                       is_active, created_at, updated_at
                FROM vessels
                {$where}
                ORDER BY vessel_name";

        $stmt = $db->prepare($sql);
        foreach ($params as $placeholder => $value) {
            $stmt->bindValue($placeholder, $value);
        }

        $stmt->execute();
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    public function getVesselById(int $vesselId): ?array
    {
        $db = $this->database->getConnection();

        $sql = "SELECT vessel_id, imo_number, vessel_name, call_sign, mmsi, vessel_type, flag_state,
                       gross_tonnage, length, beam, draft, owner_company, captain_name, emergency_contact,
                       is_active, created_at, updated_at
                FROM vessels
                WHERE vessel_id = :vessel_id";

        $stmt = $db->prepare($sql);
        $stmt->bindValue(':vessel_id', $vesselId, \PDO::PARAM_INT);
        $stmt->execute();

        $row = $stmt->fetch(\PDO::FETCH_ASSOC);
        if (!$row) {
            return null;
        }

        $positionSql = "SELECT position_id, latitude, longitude, speed_knots, course_degrees,
                                heading_degrees, navigation_status, timestamp
                        FROM vessel_positions
                        WHERE vessel_id = :vessel_id
                        ORDER BY timestamp DESC
                        LIMIT 1";

        $positionStmt = $db->prepare($positionSql);
        $positionStmt->bindValue(':vessel_id', $vesselId, \PDO::PARAM_INT);
        $positionStmt->execute();
        $position = $positionStmt->fetch(\PDO::FETCH_ASSOC) ?: null;

        if ($position) {
            $position['latitude'] = (float) $position['latitude'];
            $position['longitude'] = (float) $position['longitude'];
            $position['speed_knots'] = $position['speed_knots'] !== null ? (float) $position['speed_knots'] : null;
            $position['course_degrees'] = $position['course_degrees'] !== null ? (float) $position['course_degrees'] : null;
            $position['heading_degrees'] = $position['heading_degrees'] !== null ? (float) $position['heading_degrees'] : null;
        }

        $row['current_position'] = $position;
        return $row;
    }

    public function createVessel(array $data): int
    {
        $db = $this->database->getConnection();

        $sql = "INSERT INTO vessels (
                    imo_number, vessel_name, vessel_type, captain_name, 
                    emergency_contact, owner_company, flag_state, 
                    gross_tonnage, length, beam, draft, is_active, 
                    created_at, updated_at
                ) VALUES (
                    :imo_number, :vessel_name, :vessel_type, :captain_name,
                    :emergency_contact, :owner_company, :flag_state,
                    :gross_tonnage, :length, :beam, :draft, :is_active,
                    NOW(), NOW()
                )";

        $stmt = $db->prepare($sql);
        
        // Map frontend field names to database column names
        $params = [
            ':imo_number' => $data['imo_number'],
            ':vessel_name' => $data['vessel_name'],
            ':vessel_type' => $data['vessel_type'],
            ':captain_name' => $data['captain_name'],
            ':emergency_contact' => $data['contact_number'] ?? null,
            ':owner_company' => $data['owner_company'] ?? null,
            ':flag_state' => $data['flag_state'] ?? null,
            ':gross_tonnage' => $data['gross_tonnage'] ?? null,
            ':length' => $data['length'] ?? null,
            ':beam' => $data['width'] ?? null, // width maps to beam
            ':draft' => $data['draft'] ?? null,
            ':is_active' => $data['is_active'] ?? true
        ];

        foreach ($params as $placeholder => $value) {
            $stmt->bindValue($placeholder, $value);
        }

        $stmt->execute();
        return (int) $db->lastInsertId();
    }

    public function updateVessel(int $vesselId, array $data): bool
    {
        $db = $this->database->getConnection();

        // Build dynamic update query
        $setParts = [];
        $params = [':vessel_id' => $vesselId];

        $fieldMapping = [
            'vessel_name' => 'vessel_name',
            'vessel_type' => 'vessel_type',
            'captain_name' => 'captain_name',
            'contact_number' => 'emergency_contact',
            'email' => 'email',
            'length' => 'length',
            'width' => 'beam',
            'draft' => 'draft',
            'gross_tonnage' => 'gross_tonnage',
            'flag_state' => 'flag_state',
            'port_of_registry' => 'port_of_registry',
            'is_active' => 'is_active'
        ];

        foreach ($data as $field => $value) {
            if (isset($fieldMapping[$field])) {
                $dbField = $fieldMapping[$field];
                $setParts[] = "{$dbField} = :{$dbField}";
                $params[":{$dbField}"] = $value;
            }
        }

        if (empty($setParts)) {
            return false;
        }

        $setParts[] = "updated_at = NOW()";
        $setClause = implode(', ', $setParts);

        $sql = "UPDATE vessels SET {$setClause} WHERE vessel_id = :vessel_id";
        
        $stmt = $db->prepare($sql);
        foreach ($params as $placeholder => $value) {
            $stmt->bindValue($placeholder, $value);
        }

        $stmt->execute();
        return $stmt->rowCount() > 0;
    }

    public function deleteVessel(int $vesselId): bool
    {
        $db = $this->database->getConnection();

        // Check if vessel exists and has no active incidents
        $checkSql = "SELECT COUNT(*) as incident_count 
                     FROM incidents 
                     WHERE vessel_id = :vessel_id AND status IN ('open', 'in_progress')";
        
        $checkStmt = $db->prepare($checkSql);
        $checkStmt->bindValue(':vessel_id', $vesselId, \PDO::PARAM_INT);
        $checkStmt->execute();
        
        $result = $checkStmt->fetch(\PDO::FETCH_ASSOC);
        if ($result['incident_count'] > 0) {
            throw new \Exception('Cannot delete vessel with active incidents');
        }

        // Soft delete - mark as inactive instead of hard delete
        $sql = "UPDATE vessels SET is_active = 0, updated_at = NOW() WHERE vessel_id = :vessel_id";
        
        $stmt = $db->prepare($sql);
        $stmt->bindValue(':vessel_id', $vesselId, \PDO::PARAM_INT);
        $stmt->execute();

        return $stmt->rowCount() > 0;
    }

    public function getVesselTypes(): array
    {
        return [
            'cargo' => 'Cargo Ship',
            'tanker' => 'Tanker',
            'passenger' => 'Passenger Ship',
            'fishing' => 'Fishing Vessel',
            'pleasure' => 'Pleasure Craft',
            'tug' => 'Tug Boat',
            'pilot' => 'Pilot Vessel',
            'search_rescue' => 'Search & Rescue',
            'military' => 'Military Vessel',
            'research' => 'Research Vessel',
            'other' => 'Other'
        ];
    }
}
