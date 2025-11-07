<?php

namespace MERS\Services;

use MERS\Config\Database;
use PDO;

class IncidentService
{
    private PDO $db;

    public function __construct(Database $database)
    {
        $this->db = $database->getConnection();
    }

    public function getAll(array $filters = []): array
    {
        $sql = "SELECT i.*, v.vessel_name, v.vessel_type, v.call_sign, v.imo_number, v.mmsi
                FROM incidents i
                LEFT JOIN vessels v ON i.vessel_id = v.vessel_id";

        $conditions = [];
        $params = [];

        if (!empty($filters['status'])) {
            $conditions[] = 'i.status = :status';
            $params[':status'] = $filters['status'];
        }

        if (!empty($filters['severity'])) {
            $conditions[] = 'i.severity = :severity';
            $params[':severity'] = $filters['severity'];
        }

        if (!empty($filters['incident_type'])) {
            $conditions[] = 'i.incident_type = :incident_type';
            $params[':incident_type'] = $filters['incident_type'];
        }

        if ($conditions) {
            $sql .= ' WHERE ' . implode(' AND ', $conditions);
        }

        $sql .= ' ORDER BY i.reported_at DESC LIMIT 100';

        $stmt = $this->db->prepare($sql);
        foreach ($params as $placeholder => $value) {
            $stmt->bindValue($placeholder, $value);
        }

        $stmt->execute();
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

        return array_map([$this, 'mapIncidentRow'], $rows);
    }

    public function getById(int $incidentId): ?array
    {
        $sql = "SELECT i.*, v.vessel_name, v.vessel_type, v.call_sign, v.imo_number, v.mmsi
                FROM incidents i
                LEFT JOIN vessels v ON i.vessel_id = v.vessel_id
                WHERE i.incident_id = :incident_id";

        $stmt = $this->db->prepare($sql);
        $stmt->bindValue(':incident_id', $incidentId, PDO::PARAM_INT);
        $stmt->execute();

        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$row) {
            return null;
        }

        return $this->mapIncidentRow($row);
    }

    public function getRecent(int $limit = 10): array
    {
        $limit = max(1, min($limit, 50));

        $sql = "SELECT i.*, v.vessel_name, v.vessel_type, v.call_sign, v.imo_number, v.mmsi
                FROM incidents i
                LEFT JOIN vessels v ON i.vessel_id = v.vessel_id
                ORDER BY i.reported_at DESC
                LIMIT :limit";

        $stmt = $this->db->prepare($sql);
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->execute();

        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

        return array_map([$this, 'mapIncidentRow'], $rows);
    }

    private function mapIncidentRow(array $row): array
    {
        return [
            'incident_id' => (int) $row['incident_id'],
            'incident_number' => $row['incident_number'],
            'incident_type' => $row['incident_type'],
            'severity' => $row['severity'],
            'status' => $row['status'],
            'latitude' => $row['latitude'] !== null ? (float) $row['latitude'] : null,
            'longitude' => $row['longitude'] !== null ? (float) $row['longitude'] : null,
            'description' => $row['description'],
            'reported_by' => $row['reported_by'] !== null ? (int) $row['reported_by'] : null,
            'assigned_to' => $row['assigned_to'] !== null ? (int) $row['assigned_to'] : null,
            'occurred_at' => $row['occurred_at'],
            'reported_at' => $row['reported_at'],
            'resolved_at' => $row['resolved_at'],
            'weather_conditions' => $row['weather_conditions'],
            'casualties' => $row['casualties'] !== null ? (int) $row['casualties'] : null,
            'damage_assessment' => $row['damage_assessment'],
            'response_actions' => $row['response_actions'],
            'lessons_learned' => $row['lessons_learned'],
            'vessel' => $row['vessel_id'] ? [
                'vessel_id' => (int) $row['vessel_id'],
                'vessel_name' => $row['vessel_name'],
                'vessel_type' => $row['vessel_type'],
                'call_sign' => $row['call_sign'],
                'imo_number' => $row['imo_number'],
                'mmsi' => $row['mmsi'],
            ] : null,
        ];
    }
}
