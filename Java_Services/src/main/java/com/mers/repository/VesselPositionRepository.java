package com.mers.repository;

import com.mers.model.Vessel;
import com.mers.model.VesselPosition;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Repository interface for VesselPosition entity operations
 */
@Repository
public interface VesselPositionRepository extends JpaRepository<VesselPosition, Long> {

    /**
     * Find latest position for a vessel
     */
    Optional<VesselPosition> findTopByVesselOrderByTimestampDesc(Vessel vessel);

    /**
     * Find latest position by vessel ID
     */
    @Query("SELECT vp FROM VesselPosition vp WHERE vp.vessel.vesselId = :vesselId ORDER BY vp.timestamp DESC LIMIT 1")
    Optional<VesselPosition> findLatestPositionByVesselId(@Param("vesselId") Long vesselId);

    /**
     * Find positions for a vessel within time range
     */
    List<VesselPosition> findByVesselAndTimestampBetweenOrderByTimestampDesc(
        Vessel vessel, LocalDateTime startTime, LocalDateTime endTime);

    /**
     * Find positions by vessel ID within time range
     */
    @Query("""
        SELECT vp FROM VesselPosition vp 
        WHERE vp.vessel.vesselId = :vesselId 
        AND vp.timestamp BETWEEN :startTime AND :endTime 
        ORDER BY vp.timestamp DESC
        """)
    List<VesselPosition> findByVesselIdAndTimeRange(@Param("vesselId") Long vesselId,
                                                  @Param("startTime") LocalDateTime startTime,
                                                  @Param("endTime") LocalDateTime endTime);

    /**
     * Find recent positions for a vessel (last N positions)
     */
    @Query("""
        SELECT vp FROM VesselPosition vp 
        WHERE vp.vessel.vesselId = :vesselId 
        ORDER BY vp.timestamp DESC 
        LIMIT :limit
        """)
    List<VesselPosition> findRecentPositionsByVesselId(@Param("vesselId") Long vesselId, 
                                                     @Param("limit") int limit);

    /**
     * Find all latest positions for active vessels
     */
    @Query("""
        SELECT vp FROM VesselPosition vp
        WHERE vp.vessel.isActive = true
        AND vp.timestamp = (
            SELECT MAX(vp2.timestamp) 
            FROM VesselPosition vp2 
            WHERE vp2.vessel.vesselId = vp.vessel.vesselId
        )
        """)
    List<VesselPosition> findLatestPositionsForActiveVessels();

    /**
     * Find positions within geographical bounds
     */
    @Query("""
        SELECT vp FROM VesselPosition vp 
        WHERE vp.vessel.isActive = true
        AND vp.latitude BETWEEN :minLat AND :maxLat 
        AND vp.longitude BETWEEN :minLon AND :maxLon
        AND vp.timestamp >= :since
        ORDER BY vp.timestamp DESC
        """)
    List<VesselPosition> findPositionsInBounds(@Param("minLat") double minLat,
                                             @Param("maxLat") double maxLat,
                                             @Param("minLon") double minLon,
                                             @Param("maxLon") double maxLon,
                                             @Param("since") LocalDateTime since);

    /**
     * Find positions within radius of a point
     */
    @Query("""
        SELECT vp FROM VesselPosition vp 
        WHERE vp.vessel.isActive = true
        AND (6371 * acos(cos(radians(:centerLat)) * cos(radians(vp.latitude)) * 
             cos(radians(vp.longitude) - radians(:centerLon)) + 
             sin(radians(:centerLat)) * sin(radians(vp.latitude)))) <= :radiusKm
        AND vp.timestamp >= :since
        ORDER BY vp.timestamp DESC
        """)
    List<VesselPosition> findPositionsWithinRadius(@Param("centerLat") double centerLat,
                                                 @Param("centerLon") double centerLon,
                                                 @Param("radiusKm") double radiusKm,
                                                 @Param("since") LocalDateTime since);

    /**
     * Find vessels moving faster than specified speed
     */
    @Query("""
        SELECT vp FROM VesselPosition vp 
        WHERE vp.vessel.isActive = true
        AND vp.speedKnots > :speedThreshold
        AND vp.timestamp >= :since
        ORDER BY vp.speedKnots DESC
        """)
    List<VesselPosition> findHighSpeedPositions(@Param("speedThreshold") double speedThreshold,
                                              @Param("since") LocalDateTime since);

    /**
     * Find positions by data source
     */
    List<VesselPosition> findByDataSourceAndTimestampAfterOrderByTimestampDesc(
        VesselPosition.DataSource dataSource, LocalDateTime since);

    /**
     * Find positions by navigation status
     */
    List<VesselPosition> findByNavigationStatusAndTimestampAfterOrderByTimestampDesc(
        VesselPosition.NavigationStatus navigationStatus, LocalDateTime since);

    /**
     * Count positions for a vessel
     */
    long countByVessel(Vessel vessel);

    /**
     * Count positions within time range
     */
    long countByTimestampBetween(LocalDateTime startTime, LocalDateTime endTime);

    /**
     * Delete old positions (for cleanup)
     */
    void deleteByTimestampBefore(LocalDateTime cutoffTime);

    /**
     * Find vessels that haven't reported position recently
     */
    @Query("""
        SELECT DISTINCT v FROM Vessel v 
        WHERE v.isActive = true
        AND v.vesselId NOT IN (
            SELECT DISTINCT vp.vessel.vesselId 
            FROM VesselPosition vp 
            WHERE vp.timestamp >= :cutoffTime
        )
        """)
    List<Vessel> findVesselsWithoutRecentPositions(@Param("cutoffTime") LocalDateTime cutoffTime);

    /**
     * Get vessel track (ordered positions) for analysis
     */
    @Query("""
        SELECT vp FROM VesselPosition vp 
        WHERE vp.vessel.vesselId = :vesselId 
        AND vp.timestamp BETWEEN :startTime AND :endTime 
        ORDER BY vp.timestamp ASC
        """)
    List<VesselPosition> getVesselTrack(@Param("vesselId") Long vesselId,
                                      @Param("startTime") LocalDateTime startTime,
                                      @Param("endTime") LocalDateTime endTime);

    /**
     * Find positions with significant course changes
     */
    @Query("""
        SELECT vp1 FROM VesselPosition vp1 
        WHERE vp1.vessel.vesselId = :vesselId 
        AND EXISTS (
            SELECT vp2 FROM VesselPosition vp2 
            WHERE vp2.vessel.vesselId = vp1.vessel.vesselId 
            AND vp2.timestamp < vp1.timestamp 
            AND vp2.timestamp >= vp1.timestamp - INTERVAL 1 HOUR
            AND ABS(vp1.courseDegrees - vp2.courseDegrees) > :courseChangeThreshold
        )
        AND vp1.timestamp >= :since
        ORDER BY vp1.timestamp DESC
        """)
    List<VesselPosition> findSignificantCourseChanges(@Param("vesselId") Long vesselId,
                                                    @Param("courseChangeThreshold") double courseChangeThreshold,
                                                    @Param("since") LocalDateTime since);
}
