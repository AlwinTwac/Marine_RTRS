<?php

namespace MERS\Repositories;

class IncidentRepository extends BaseRepository
{
    /**
     * Get all incidents with optional filters
     */
    public function findAll(array $filters = [], int $page = 1, int $limit = 20): array
    {
        [$whereClause, $params] = $this->buildWhereClause($filters);
        [$paginationClause, $paginationParams] = $this->buildPaginationClause($page, $limit);
        
        $sql = "
            SELECT 
                i.*,
                v.vessel_name,
                v.mmsi,
                u.username as reported_by_name
            FROM incidents i
            LEFT JOIN vessels v ON i.vessel_id = v.vessel_id
            LEFT JOIN users u ON i.reported_by = u.user_id
            $whereClause
            ORDER BY i.created_at DESC
            $paginationClause
        ";

        $allParams = array_merge($params, $paginationParams);
        return $this->fetchAll($sql, $allParams);
    }

    /**
     * Find incident by ID
     */
    public function findById(int $incidentId): ?array
    {
        $sql = "
            SELECT 
                i.*,
                v.vessel_name,
                v.mmsi,
                u.username as reported_by_name
            FROM incidents i
            LEFT JOIN vessels v ON i.vessel_id = v.vessel_id
            LEFT JOIN users u ON i.reported_by = u.user_id
            WHERE i.incident_id = :incident_id
        ";

        return $this->fetchOne($sql, ['incident_id' => $incidentId]);
    }

    /**
     * Create new incident
     */
    public function create(array $data): int
    {
        $sql = "
            INSERT INTO incidents (
                vessel_id, incident_type, severity, title, description,
                latitude, longitude, reported_by, status, created_at
            ) VALUES (
                :vessel_id, :incident_type, :severity, :title, :description,
                :latitude, :longitude, :reported_by, :status, NOW()
            )
        ";

        $this->execute($sql, $data);
        return (int) $this->getLastInsertId();
    }

    /**
     * Update incident
     */
    public function update(int $incidentId, array $data): bool
    {
        $data['incident_id'] = $incidentId;
        $data['updated_at'] = date('Y-m-d H:i:s');

        $sql = "
            UPDATE incidents SET
                vessel_id = :vessel_id,
                incident_type = :incident_type,
                severity = :severity,
                title = :title,
                description = :description,
                latitude = :latitude,
                longitude = :longitude,
                status = :status,
                resolution_notes = :resolution_notes,
                resolved_at = :resolved_at,
                updated_at = :updated_at
            WHERE incident_id = :incident_id
        ";

        $stmt = $this->execute($sql, $data);
        return $stmt->rowCount() > 0;
    }

    /**
     * Update incident status
     */
    public function updateStatus(int $incidentId, string $status, ?string $notes = null): bool
    {
        $data = [
            'incident_id' => $incidentId,
            'status' => $status,
            'updated_at' => date('Y-m-d H:i:s')
        ];

        $sql = "
            UPDATE incidents SET
                status = :status,
                updated_at = :updated_at
        ";

        if ($status === 'resolved' || $status === 'closed') {
            $sql .= ", resolved_at = :resolved_at";
            $data['resolved_at'] = date('Y-m-d H:i:s');
        }

        if ($notes !== null) {
            $sql .= ", resolution_notes = :resolution_notes";
            $data['resolution_notes'] = $notes;
        }

        $sql .= " WHERE incident_id = :incident_id";

        $stmt = $this->execute($sql, $data);
        return $stmt->rowCount() > 0;
    }

    /**
     * Delete incident
     */
    public function delete(int $incidentId): bool
    {
        $sql = "DELETE FROM incidents WHERE incident_id = :incident_id";
        $stmt = $this->execute($sql, ['incident_id' => $incidentId]);
        return $stmt->rowCount() > 0;
    }

    /**
     * Get incidents by vessel
     */
    public function findByVessel(int $vesselId): array
    {
        return $this->findAll(['vessel_id' => $vesselId]);
    }

    /**
     * Get incidents by status
     */
    public function findByStatus(string $status): array
    {
        return $this->findAll(['status' => $status]);
    }

    /**
     * Get incidents by severity
     */
    public function findBySeverity(string $severity): array
    {
        return $this->findAll(['severity' => $severity]);
    }

    /**
     * Get active incidents (open, in_progress)
     */
    public function findActive(): array
    {
        $sql = "
            SELECT 
                i.*,
                v.vessel_name,
                v.mmsi,
                u.username as reported_by_name
            FROM incidents i
            LEFT JOIN vessels v ON i.vessel_id = v.vessel_id
            LEFT JOIN users u ON i.reported_by = u.user_id
            WHERE i.status IN ('open', 'in_progress')
            ORDER BY i.severity DESC, i.created_at DESC
        ";

        return $this->fetchAll($sql);
    }

    /**
     * Get incidents in area (bounding box)
     */
    public function findInArea(float $minLat, float $maxLat, float $minLon, float $maxLon): array
    {
        $sql = "
            SELECT 
                i.*,
                v.vessel_name,
                v.mmsi,
                u.username as reported_by_name
            FROM incidents i
            LEFT JOIN vessels v ON i.vessel_id = v.vessel_id
            LEFT JOIN users u ON i.reported_by = u.user_id
            WHERE i.latitude BETWEEN :min_lat AND :max_lat
                AND i.longitude BETWEEN :min_lon AND :max_lon
            ORDER BY i.created_at DESC
        ";

        return $this->fetchAll($sql, [
            'min_lat' => $minLat,
            'max_lat' => $maxLat,
            'min_lon' => $minLon,
            'max_lon' => $maxLon
        ]);
    }

    /**
     * Get incident statistics
     */
    public function getStatistics(int $days = 30): array
    {
        $sql = "
            SELECT 
                COUNT(*) as total_incidents,
                SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) as open_incidents,
                SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_incidents,
                SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) as resolved_incidents,
                SUM(CASE WHEN severity = 'critical' THEN 1 ELSE 0 END) as critical_incidents,
                SUM(CASE WHEN severity = 'high' THEN 1 ELSE 0 END) as high_incidents,
                SUM(CASE WHEN severity = 'medium' THEN 1 ELSE 0 END) as medium_incidents,
                SUM(CASE WHEN severity = 'low' THEN 1 ELSE 0 END) as low_incidents
            FROM incidents 
            WHERE created_at >= DATE_SUB(NOW(), INTERVAL :days DAY)
        ";

        return $this->fetchOne($sql, ['days' => $days]) ?: [];
    }

    /**
     * Get recent incidents
     */
    public function findRecent(int $limit = 10): array
    {
        $sql = "
            SELECT 
                i.*,
                v.vessel_name,
                v.mmsi,
                u.username as reported_by_name
            FROM incidents i
            LEFT JOIN vessels v ON i.vessel_id = v.vessel_id
            LEFT JOIN users u ON i.reported_by = u.user_id
            ORDER BY i.created_at DESC
            LIMIT :limit
        ";

        return $this->fetchAll($sql, ['limit' => $limit]);
    }

    /**
     * Count total incidents
     */
    public function count(array $filters = []): int
    {
        [$whereClause, $params] = $this->buildWhereClause($filters);
        
        $sql = "SELECT COUNT(*) as total FROM incidents $whereClause";
        $result = $this->fetchOne($sql, $params);
        
        return (int) ($result['total'] ?? 0);
    }
}
