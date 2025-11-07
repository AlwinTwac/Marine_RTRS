package com.mers.repository;

import com.mers.model.GeofenceZone;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Repository interface for GeofenceZone entity operations
 */
@Repository
public interface GeofenceZoneRepository extends JpaRepository<GeofenceZone, Long> {

    /**
     * Find all active geofence zones
     */
    List<GeofenceZone> findByIsActiveTrue();

    /**
     * Find geofence zones by type
     */
    List<GeofenceZone> findByZoneTypeAndIsActiveTrue(GeofenceZone.ZoneType zoneType);

    /**
     * Find geofence zones by name (case insensitive)
     */
    List<GeofenceZone> findByZoneNameContainingIgnoreCaseAndIsActiveTrue(String name);

    /**
     * Find restricted zones (restricted and hazardous)
     */
    @Query("""
        SELECT gz FROM GeofenceZone gz 
        WHERE gz.isActive = true 
        AND (gz.zoneType = 'RESTRICTED' OR gz.zoneType = 'HAZARDOUS')
        ORDER BY gz.zoneName
        """)
    List<GeofenceZone> findRestrictedZones();

    /**
     * Find zones created by a specific user
     */
    List<GeofenceZone> findByCreatedByAndIsActiveTrue(Long createdBy);

    /**
     * Find zones created within a time period
     */
    List<GeofenceZone> findByCreatedAtBetweenAndIsActiveTrue(LocalDateTime startTime, LocalDateTime endTime);

    /**
     * Count active zones by type
     */
    long countByZoneTypeAndIsActiveTrue(GeofenceZone.ZoneType zoneType);

    /**
     * Count all active zones
     */
    long countByIsActiveTrue();

    /**
     * Find zones that might contain a point (basic bounding box check)
     * Note: This is a simplified check - actual point-in-polygon testing should be done in the service layer
     */
    @Query("""
        SELECT gz FROM GeofenceZone gz 
        WHERE gz.isActive = true 
        AND gz.coordinates IS NOT NULL
        ORDER BY gz.zoneName
        """)
    List<GeofenceZone> findZonesForPointCheck();

    /**
     * Search zones by multiple criteria
     */
    @Query("""
        SELECT gz FROM GeofenceZone gz 
        WHERE gz.isActive = true
        AND (:name IS NULL OR LOWER(gz.zoneName) LIKE LOWER(CONCAT('%', :name, '%')))
        AND (:zoneType IS NULL OR gz.zoneType = :zoneType)
        AND (:description IS NULL OR LOWER(gz.description) LIKE LOWER(CONCAT('%', :description, '%')))
        ORDER BY gz.zoneName
        """)
    List<GeofenceZone> searchZones(@Param("name") String name,
                                 @Param("zoneType") GeofenceZone.ZoneType zoneType,
                                 @Param("description") String description);

    /**
     * Find recently created zones
     */
    @Query("""
        SELECT gz FROM GeofenceZone gz 
        WHERE gz.isActive = true 
        AND gz.createdAt >= :since
        ORDER BY gz.createdAt DESC
        """)
    List<GeofenceZone> findRecentlyCreatedZones(@Param("since") LocalDateTime since);

    /**
     * Find recently updated zones
     */
    @Query("""
        SELECT gz FROM GeofenceZone gz 
        WHERE gz.isActive = true 
        AND gz.updatedAt IS NOT NULL
        AND gz.updatedAt >= :since
        ORDER BY gz.updatedAt DESC
        """)
    List<GeofenceZone> findRecentlyUpdatedZones(@Param("since") LocalDateTime since);
}
