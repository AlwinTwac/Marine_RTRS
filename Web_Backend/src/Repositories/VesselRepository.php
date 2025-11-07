<?php

namespace MERS\Repositories;

class VesselRepository extends BaseRepository
{
    /**
     * Get all vessels with optional filters
     */
    public function findAll(array $filters = []): array
    {
        [$whereClause, $params] = $this->buildWhereClause($filters);
        
        $sql = "
            SELECT 
                v.*,
                vp.latitude,
                vp.longitude,
                vp.speed,
                vp.heading,
                vp.timestamp as last_position_update
            FROM vessels v
            LEFT JOIN vessel_positions vp ON v.vessel_id = vp.vessel_id 
                AND vp.timestamp = (
                    SELECT MAX(timestamp) 
                    FROM vessel_positions 
                    WHERE vessel_id = v.vessel_id
                )
            $whereClause
            ORDER BY v.vessel_name ASC
        ";

        return $this->fetchAll($sql, $params);
    }

    /**
     * Find vessel by ID
     */
    public function findById(int $vesselId): ?array
    {
        $sql = "
            SELECT 
                v.*,
                vp.latitude,
                vp.longitude,
                vp.speed,
                vp.heading,
                vp.timestamp as last_position_update
            FROM vessels v
            LEFT JOIN vessel_positions vp ON v.vessel_id = vp.vessel_id 
                AND vp.timestamp = (
                    SELECT MAX(timestamp) 
                    FROM vessel_positions 
                    WHERE vessel_id = v.vessel_id
                )
            WHERE v.vessel_id = :vessel_id
        ";

        return $this->fetchOne($sql, ['vessel_id' => $vesselId]);
    }

    /**
     * Find vessel by MMSI
     */
    public function findByMmsi(string $mmsi): ?array
    {
        $sql = "SELECT * FROM vessels WHERE mmsi = :mmsi";
        return $this->fetchOne($sql, ['mmsi' => $mmsi]);
    }

    /**
     * Create new vessel
     */
    public function create(array $data): int
    {
        $sql = "
            INSERT INTO vessels (
                vessel_name, mmsi, imo, call_sign, vessel_type, 
                length, width, draft, captain_name, owner_company,
                contact_email, contact_phone, is_active, created_at
            ) VALUES (
                :vessel_name, :mmsi, :imo, :call_sign, :vessel_type,
                :length, :width, :draft, :captain_name, :owner_company,
                :contact_email, :contact_phone, :is_active, NOW()
            )
        ";

        $this->execute($sql, $data);
        return (int) $this->getLastInsertId();
    }

    /**
     * Update vessel
     */
    public function update(int $vesselId, array $data): bool
    {
        $data['vessel_id'] = $vesselId;
        $data['updated_at'] = date('Y-m-d H:i:s');

        $sql = "
            UPDATE vessels SET
                vessel_name = :vessel_name,
                mmsi = :mmsi,
                imo = :imo,
                call_sign = :call_sign,
                vessel_type = :vessel_type,
                length = :length,
                width = :width,
                draft = :draft,
                captain_name = :captain_name,
                owner_company = :owner_company,
                contact_email = :contact_email,
                contact_phone = :contact_phone,
                is_active = :is_active,
                updated_at = :updated_at
            WHERE vessel_id = :vessel_id
        ";

        $stmt = $this->execute($sql, $data);
        return $stmt->rowCount() > 0;
    }

    /**
     * Delete vessel
     */
    public function delete(int $vesselId): bool
    {
        $sql = "DELETE FROM vessels WHERE vessel_id = :vessel_id";
        $stmt = $this->execute($sql, ['vessel_id' => $vesselId]);
        return $stmt->rowCount() > 0;
    }

    /**
     * Get vessels by type
     */
    public function findByType(string $vesselType): array
    {
        return $this->findAll(['vessel_type' => $vesselType]);
    }

    /**
     * Get active vessels
     */
    public function findActive(): array
    {
        return $this->findAll(['is_active' => 1]);
    }

    /**
     * Update vessel position
     */
    public function updatePosition(int $vesselId, array $positionData): bool
    {
        $positionData['vessel_id'] = $vesselId;
        
        $sql = "
            INSERT INTO vessel_positions (
                vessel_id, latitude, longitude, speed, heading, 
                altitude, course, timestamp, source
            ) VALUES (
                :vessel_id, :latitude, :longitude, :speed, :heading,
                :altitude, :course, :timestamp, :source
            )
        ";

        $stmt = $this->execute($sql, $positionData);
        return $stmt->rowCount() > 0;
    }

    /**
     * Get vessel position history
     */
    public function getPositionHistory(int $vesselId, int $hours = 24): array
    {
        $sql = "
            SELECT * FROM vessel_positions 
            WHERE vessel_id = :vessel_id 
                AND timestamp >= DATE_SUB(NOW(), INTERVAL :hours HOUR)
            ORDER BY timestamp DESC
        ";

        return $this->fetchAll($sql, [
            'vessel_id' => $vesselId,
            'hours' => $hours
        ]);
    }

    /**
     * Get vessels in area (bounding box)
     */
    public function findInArea(float $minLat, float $maxLat, float $minLon, float $maxLon): array
    {
        $sql = "
            SELECT DISTINCT v.*, vp.latitude, vp.longitude, vp.speed, vp.heading
            FROM vessels v
            INNER JOIN vessel_positions vp ON v.vessel_id = vp.vessel_id
            WHERE vp.latitude BETWEEN :min_lat AND :max_lat
                AND vp.longitude BETWEEN :min_lon AND :max_lon
                AND vp.timestamp >= DATE_SUB(NOW(), INTERVAL 1 HOUR)
        ";

        return $this->fetchAll($sql, [
            'min_lat' => $minLat,
            'max_lat' => $maxLat,
            'min_lon' => $minLon,
            'max_lon' => $maxLon
        ]);
    }
}
