package com.mers.repository;

import com.mers.model.Vessel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository interface for Vessel entity operations
 */
@Repository
public interface VesselRepository extends JpaRepository<Vessel, Long> {

    /**
     * Find vessel by MMSI
     */
    Optional<Vessel> findByMmsi(String mmsi);

    /**
     * Find vessel by IMO number
     */
    Optional<Vessel> findByImoNumber(String imoNumber);

    /**
     * Find vessel by call sign
     */
    Optional<Vessel> findByCallSign(String callSign);

    /**
     * Find all active vessels
     */
    List<Vessel> findByIsActiveTrue();

    /**
     * Find vessels by type
     */
    List<Vessel> findByVesselTypeAndIsActiveTrue(Vessel.VesselType vesselType);

    /**
     * Find vessels by name containing (case insensitive)
     */
    List<Vessel> findByVesselNameContainingIgnoreCaseAndIsActiveTrue(String name);

    /**
     * Find vessels by owner company
     */
    List<Vessel> findByOwnerCompanyContainingIgnoreCaseAndIsActiveTrue(String ownerCompany);

    /**
     * Find vessels in a geographical area using their latest positions
     */
    @Query("""
        SELECT DISTINCT v FROM Vessel v 
        JOIN VesselPosition vp ON v.vesselId = vp.vessel.vesselId
        WHERE v.isActive = true
        AND vp.timestamp = (
            SELECT MAX(vp2.timestamp) 
            FROM VesselPosition vp2 
            WHERE vp2.vessel.vesselId = v.vesselId
        )
        AND (6371 * acos(cos(radians(:centerLat)) * cos(radians(vp.latitude)) * 
             cos(radians(vp.longitude) - radians(:centerLon)) + 
             sin(radians(:centerLat)) * sin(radians(vp.latitude)))) <= :radiusKm
        """)
    List<Vessel> findVesselsInRadius(@Param("centerLat") double centerLat, 
                                   @Param("centerLon") double centerLon, 
                                   @Param("radiusKm") double radiusKm);

    /**
     * Find vessels with positions updated within specified hours
     */
    @Query("""
        SELECT DISTINCT v FROM Vessel v 
        JOIN VesselPosition vp ON v.vesselId = vp.vessel.vesselId
        WHERE v.isActive = true
        AND vp.timestamp >= CURRENT_TIMESTAMP - INTERVAL :hours HOUR
        """)
    List<Vessel> findVesselsWithRecentPositions(@Param("hours") int hours);

    /**
     * Count active vessels
     */
    long countByIsActiveTrue();

    /**
     * Count vessels by type
     */
    long countByVesselTypeAndIsActiveTrue(Vessel.VesselType vesselType);

    /**
     * Find vessels without recent position updates
     */
    @Query("""
        SELECT v FROM Vessel v 
        WHERE v.isActive = true
        AND v.vesselId NOT IN (
            SELECT DISTINCT vp.vessel.vesselId 
            FROM VesselPosition vp 
            WHERE vp.timestamp >= CURRENT_TIMESTAMP - INTERVAL :hours HOUR
        )
        """)
    List<Vessel> findVesselsWithoutRecentPositions(@Param("hours") int hours);

    /**
     * Find vessels by flag state
     */
    List<Vessel> findByFlagStateAndIsActiveTrue(String flagState);

    /**
     * Find vessels with emergency contacts
     */
    List<Vessel> findByEmergencyContactIsNotNullAndIsActiveTrue();

    /**
     * Search vessels by multiple criteria
     */
    @Query("""
        SELECT v FROM Vessel v 
        WHERE v.isActive = true
        AND (:name IS NULL OR LOWER(v.vesselName) LIKE LOWER(CONCAT('%', :name, '%')))
        AND (:callSign IS NULL OR LOWER(v.callSign) LIKE LOWER(CONCAT('%', :callSign, '%')))
        AND (:mmsi IS NULL OR v.mmsi = :mmsi)
        AND (:vesselType IS NULL OR v.vesselType = :vesselType)
        AND (:flagState IS NULL OR LOWER(v.flagState) LIKE LOWER(CONCAT('%', :flagState, '%')))
        ORDER BY v.vesselName
        """)
    List<Vessel> searchVessels(@Param("name") String name,
                             @Param("callSign") String callSign,
                             @Param("mmsi") String mmsi,
                             @Param("vesselType") Vessel.VesselType vesselType,
                             @Param("flagState") String flagState);
}
