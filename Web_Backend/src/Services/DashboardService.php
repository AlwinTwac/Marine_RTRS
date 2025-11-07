<?php

namespace MERS\Services;

use MERS\Config\Database;
use PDO;

class DashboardService
{
    private PDO $db;

    public function __construct(Database $database)
    {
        $this->db = $database->getConnection();
    }

    public function getStats(): array
    {
        $stats = [
            'active_vessels' => 0,
            'active_incidents' => 0,
            'active_alerts' => 0,
            'system_status' => 'OPERATIONAL',
            'avg_response_time' => null,
            'incidents_today' => 0,
            'alerts_sent' => 0,
            'vessels_change' => '0%',
            'incidents_status' => 'Monitoring all incidents',
            'alerts_status' => 'Real-time monitoring',
            'system_uptime' => 'All systems operational'
        ];

        $stats['active_vessels'] = $this->fetchCount('SELECT COUNT(*) FROM vessels WHERE is_active = 1');
        $stats['active_incidents'] = $this->fetchCount("SELECT COUNT(*) FROM incidents WHERE status NOT IN ('resolved', 'closed')");
        $stats['active_alerts'] = $this->fetchCount('SELECT COUNT(*) FROM alerts WHERE is_active = 1');

        $stats['incidents_today'] = $this->fetchCount("SELECT COUNT(*) FROM incidents WHERE DATE(reported_at) = CURDATE()");
        $stats['alerts_sent'] = $this->fetchCount("SELECT COUNT(*) FROM alert_notifications WHERE DATE(sent_at) = CURDATE()");

        $stats['avg_response_time'] = $this->fetchAverageResponseTime();

        return $stats;
    }

    public function getMapData(): array
    {
        return [
            'vessels' => $this->fetchVesselsWithPositions(),
            'incidents' => $this->fetchActiveIncidents(),
            'alerts' => $this->fetchActiveAlerts(),
        ];
    }

    private function fetchCount(string $query): int
    {
        $stmt = $this->db->query($query);
        return (int) $stmt->fetchColumn();
    }

    private function fetchAverageResponseTime(): ?string
    {
        $sql = "SELECT AVG(TIMESTAMPDIFF(MINUTE, reported_at, resolved_at)) AS avg_minutes
                FROM incidents
                WHERE resolved_at IS NOT NULL AND reported_at IS NOT NULL";

        $stmt = $this->db->query($sql);
        $avgMinutes = $stmt->fetchColumn();

        if ($avgMinutes === null) {
            return null;
        }

        $minutes = (int) round($avgMinutes);
        if ($minutes < 60) {
            return $minutes . ' mins';
        }

        $hours = intdiv($minutes, 60);
        $remainingMinutes = $minutes % 60;
        return sprintf('%dh %dm', $hours, $remainingMinutes);
    }

    private function fetchVesselsWithPositions(): array
    {
        $sql = "SELECT v.vessel_id, v.vessel_name, v.vessel_type, v.call_sign, v.imo_number, v.mmsi,
                       v.flag_state, v.length, v.beam, v.draft, v.is_active,
                       vp.position_id, vp.latitude, vp.longitude, vp.speed_knots, vp.course_degrees,
                       vp.heading_degrees, vp.navigation_status, vp.timestamp
                FROM vessels v
                LEFT JOIN (
                    SELECT vp1.*
                    FROM vessel_positions vp1
                    INNER JOIN (
                        SELECT vessel_id, MAX(timestamp) AS max_ts
                        FROM vessel_positions
                        GROUP BY vessel_id
                    ) latest ON vp1.vessel_id = latest.vessel_id AND vp1.timestamp = latest.max_ts
                ) vp ON vp.vessel_id = v.vessel_id
                WHERE v.is_active = 1
                ORDER BY v.vessel_name";

        $stmt = $this->db->query($sql);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
        $vessels = [];

        foreach ($rows as $row) {
            $vessel = [
                'vessel_id' => (int) $row['vessel_id'],
                'vessel_name' => $row['vessel_name'],
                'vessel_type' => $row['vessel_type'],
                'call_sign' => $row['call_sign'],
                'imo_number' => $row['imo_number'],
                'mmsi' => $row['mmsi'],
                'flag_state' => $row['flag_state'],
                'length' => $row['length'] !== null ? (float) $row['length'] : null,
                'beam' => $row['beam'] !== null ? (float) $row['beam'] : null,
                'draft' => $row['draft'] !== null ? (float) $row['draft'] : null,
                'is_active' => (bool) $row['is_active'],
                'current_position' => null,
            ];

            if ($row['position_id'] !== null) {
                $vessel['current_position'] = [
                    'position_id' => (int) $row['position_id'],
                    'latitude' => (float) $row['latitude'],
                    'longitude' => (float) $row['longitude'],
                    'speed_knots' => $row['speed_knots'] !== null ? (float) $row['speed_knots'] : null,
                    'course_degrees' => $row['course_degrees'] !== null ? (float) $row['course_degrees'] : null,
                    'heading_degrees' => $row['heading_degrees'] !== null ? (float) $row['heading_degrees'] : null,
                    'navigation_status' => $row['navigation_status'],
                    'timestamp' => $row['timestamp'],
                ];
            }

            $vessels[] = $vessel;
        }

        return $vessels;
    }

    private function fetchActiveIncidents(): array
    {
        $sql = "SELECT incident_id, incident_number, incident_type, severity, status,
                       latitude, longitude, description, reported_at
                FROM incidents
                WHERE status NOT IN ('resolved', 'closed')
                ORDER BY reported_at DESC
                LIMIT 25";

        $stmt = $this->db->query($sql);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

        return array_map(function (array $row) {
            return [
                'incident_id' => (int) $row['incident_id'],
                'incident_number' => $row['incident_number'],
                'incident_type' => $row['incident_type'],
                'severity' => $row['severity'],
                'status' => $row['status'],
                'latitude' => $row['latitude'] !== null ? (float) $row['latitude'] : null,
                'longitude' => $row['longitude'] !== null ? (float) $row['longitude'] : null,
                'description' => $row['description'],
                'reported_at' => $row['reported_at'],
            ];
        }, $rows);
    }

    private function fetchActiveAlerts(): array
    {
        $sql = "SELECT alert_id, alert_type, priority, title, message, latitude, longitude,
                       radius_km, created_at
                FROM alerts
                WHERE is_active = 1
                ORDER BY created_at DESC
                LIMIT 25";

        $stmt = $this->db->query($sql);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

        return array_map(function (array $row) {
            return [
                'alert_id' => (int) $row['alert_id'],
                'alert_type' => $row['alert_type'],
                'priority' => $row['priority'],
                'title' => $row['title'],
                'message' => $row['message'],
                'latitude' => $row['latitude'] !== null ? (float) $row['latitude'] : null,
                'longitude' => $row['longitude'] !== null ? (float) $row['longitude'] : null,
                'radius_km' => $row['radius_km'] !== null ? (float) $row['radius_km'] : null,
                'created_at' => $row['created_at'],
            ];
        }, $rows);
    }
}
