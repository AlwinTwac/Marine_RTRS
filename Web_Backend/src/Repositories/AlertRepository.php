<?php

namespace MERS\Repositories;

class AlertRepository extends BaseRepository
{
    /**
     * Get all alerts with optional filters
     */
    public function findAll(array $filters = [], int $page = 1, int $limit = 20): array
    {
        [$whereClause, $params] = $this->buildWhereClause($filters);
        [$paginationClause, $paginationParams] = $this->buildPaginationClause($page, $limit);
        
        $sql = "
            SELECT 
                a.*,
                v.vessel_name,
                v.mmsi,
                i.title as incident_title,
                u.username as created_by_name
            FROM alerts a
            LEFT JOIN vessels v ON a.vessel_id = v.vessel_id
            LEFT JOIN incidents i ON a.incident_id = i.incident_id
            LEFT JOIN users u ON a.created_by = u.user_id
            $whereClause
            ORDER BY a.created_at DESC
            $paginationClause
        ";

        $allParams = array_merge($params, $paginationParams);
        return $this->fetchAll($sql, $allParams);
    }

    /**
     * Find alert by ID
     */
    public function findById(int $alertId): ?array
    {
        $sql = "
            SELECT 
                a.*,
                v.vessel_name,
                v.mmsi,
                i.title as incident_title,
                u.username as created_by_name
            FROM alerts a
            LEFT JOIN vessels v ON a.vessel_id = v.vessel_id
            LEFT JOIN incidents i ON a.incident_id = i.incident_id
            LEFT JOIN users u ON a.created_by = u.user_id
            WHERE a.alert_id = :alert_id
        ";

        return $this->fetchOne($sql, ['alert_id' => $alertId]);
    }

    /**
     * Create new alert
     */
    public function create(array $data): int
    {
        $sql = "
            INSERT INTO alerts (
                alert_type, priority, title, message, vessel_id,
                incident_id, created_by, status, created_at
            ) VALUES (
                :alert_type, :priority, :title, :message, :vessel_id,
                :incident_id, :created_by, :status, NOW()
            )
        ";

        $this->execute($sql, $data);
        return (int) $this->getLastInsertId();
    }

    /**
     * Update alert
     */
    public function update(int $alertId, array $data): bool
    {
        $data['alert_id'] = $alertId;
        $data['updated_at'] = date('Y-m-d H:i:s');

        $sql = "
            UPDATE alerts SET
                alert_type = :alert_type,
                priority = :priority,
                title = :title,
                message = :message,
                vessel_id = :vessel_id,
                incident_id = :incident_id,
                status = :status,
                updated_at = :updated_at
            WHERE alert_id = :alert_id
        ";

        $stmt = $this->execute($sql, $data);
        return $stmt->rowCount() > 0;
    }

    /**
     * Update alert status
     */
    public function updateStatus(int $alertId, string $status): bool
    {
        $data = [
            'alert_id' => $alertId,
            'status' => $status,
            'updated_at' => date('Y-m-d H:i:s')
        ];

        $sql = "
            UPDATE alerts SET
                status = :status,
                updated_at = :updated_at
        ";

        if ($status === 'acknowledged' || $status === 'resolved') {
            $sql .= ", acknowledged_at = :acknowledged_at";
            $data['acknowledged_at'] = date('Y-m-d H:i:s');
        }

        $sql .= " WHERE alert_id = :alert_id";

        $stmt = $this->execute($sql, $data);
        return $stmt->rowCount() > 0;
    }

    /**
     * Delete alert
     */
    public function delete(int $alertId): bool
    {
        $sql = "DELETE FROM alerts WHERE alert_id = :alert_id";
        $stmt = $this->execute($sql, ['alert_id' => $alertId]);
        return $stmt->rowCount() > 0;
    }

    /**
     * Get alerts by vessel
     */
    public function findByVessel(int $vesselId): array
    {
        return $this->findAll(['vessel_id' => $vesselId]);
    }

    /**
     * Get alerts by incident
     */
    public function findByIncident(int $incidentId): array
    {
        return $this->findAll(['incident_id' => $incidentId]);
    }

    /**
     * Get alerts by status
     */
    public function findByStatus(string $status): array
    {
        return $this->findAll(['status' => $status]);
    }

    /**
     * Get alerts by priority
     */
    public function findByPriority(string $priority): array
    {
        return $this->findAll(['priority' => $priority]);
    }

    /**
     * Get active alerts (pending, acknowledged)
     */
    public function findActive(): array
    {
        $sql = "
            SELECT 
                a.*,
                v.vessel_name,
                v.mmsi,
                i.title as incident_title,
                u.username as created_by_name
            FROM alerts a
            LEFT JOIN vessels v ON a.vessel_id = v.vessel_id
            LEFT JOIN incidents i ON a.incident_id = i.incident_id
            LEFT JOIN users u ON a.created_by = u.user_id
            WHERE a.status IN ('pending', 'acknowledged')
            ORDER BY 
                CASE a.priority 
                    WHEN 'critical' THEN 1
                    WHEN 'high' THEN 2
                    WHEN 'medium' THEN 3
                    WHEN 'low' THEN 4
                END,
                a.created_at DESC
        ";

        return $this->fetchAll($sql);
    }

    /**
     * Get unacknowledged alerts
     */
    public function findUnacknowledged(): array
    {
        return $this->findByStatus('pending');
    }

    /**
     * Get critical alerts
     */
    public function findCritical(): array
    {
        return $this->findByPriority('critical');
    }

    /**
     * Get recent alerts
     */
    public function findRecent(int $limit = 10): array
    {
        $sql = "
            SELECT 
                a.*,
                v.vessel_name,
                v.mmsi,
                i.title as incident_title,
                u.username as created_by_name
            FROM alerts a
            LEFT JOIN vessels v ON a.vessel_id = v.vessel_id
            LEFT JOIN incidents i ON a.incident_id = i.incident_id
            LEFT JOIN users u ON a.created_by = u.user_id
            ORDER BY a.created_at DESC
            LIMIT :limit
        ";

        return $this->fetchAll($sql, ['limit' => $limit]);
    }

    /**
     * Get alert statistics
     */
    public function getStatistics(int $days = 30): array
    {
        $sql = "
            SELECT 
                COUNT(*) as total_alerts,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_alerts,
                SUM(CASE WHEN status = 'acknowledged' THEN 1 ELSE 0 END) as acknowledged_alerts,
                SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) as resolved_alerts,
                SUM(CASE WHEN priority = 'critical' THEN 1 ELSE 0 END) as critical_alerts,
                SUM(CASE WHEN priority = 'high' THEN 1 ELSE 0 END) as high_alerts,
                SUM(CASE WHEN priority = 'medium' THEN 1 ELSE 0 END) as medium_alerts,
                SUM(CASE WHEN priority = 'low' THEN 1 ELSE 0 END) as low_alerts
            FROM alerts 
            WHERE created_at >= DATE_SUB(NOW(), INTERVAL :days DAY)
        ";

        return $this->fetchOne($sql, ['days' => $days]) ?: [];
    }

    /**
     * Count total alerts
     */
    public function count(array $filters = []): int
    {
        [$whereClause, $params] = $this->buildWhereClause($filters);
        
        $sql = "SELECT COUNT(*) as total FROM alerts $whereClause";
        $result = $this->fetchOne($sql, $params);
        
        return (int) ($result['total'] ?? 0);
    }

    /**
     * Bulk acknowledge alerts
     */
    public function bulkAcknowledge(array $alertIds, int $userId): bool
    {
        if (empty($alertIds)) {
            return false;
        }

        $placeholders = str_repeat('?,', count($alertIds) - 1) . '?';
        $params = array_merge($alertIds, [date('Y-m-d H:i:s')]);

        $sql = "
            UPDATE alerts SET
                status = 'acknowledged',
                acknowledged_at = ?,
                updated_at = ?
            WHERE alert_id IN ($placeholders)
                AND status = 'pending'
        ";

        $stmt = $this->execute($sql, $params);
        return $stmt->rowCount() > 0;
    }

    /**
     * Get alerts for notification delivery
     */
    public function findForNotification(): array
    {
        $sql = "
            SELECT 
                a.*,
                v.vessel_name,
                v.mmsi,
                v.contact_email,
                v.contact_phone
            FROM alerts a
            LEFT JOIN vessels v ON a.vessel_id = v.vessel_id
            WHERE a.status = 'pending'
                AND a.created_at >= DATE_SUB(NOW(), INTERVAL 5 MINUTE)
            ORDER BY a.priority DESC, a.created_at ASC
        ";

        return $this->fetchAll($sql);
    }
}
