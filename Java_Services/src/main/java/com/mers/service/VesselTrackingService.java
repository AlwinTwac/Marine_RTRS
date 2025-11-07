package com.mers.service;

import com.mers.model.Vessel;
import com.mers.model.VesselPosition;
import com.mers.model.GeofenceZone;
import com.mers.repository.VesselRepository;
import com.mers.repository.VesselPositionRepository;
import com.mers.repository.GeofenceZoneRepository;
import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.Point;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Service for real-time vessel tracking and monitoring
 */
@Service
@Transactional
public class VesselTrackingService {

    private static final Logger logger = LoggerFactory.getLogger(VesselTrackingService.class);
    private static final double COLLISION_RISK_DISTANCE_KM = 2.0;
    private static final double HIGH_SPEED_THRESHOLD_KNOTS = 25.0;

    @Autowired
    private VesselRepository vesselRepository;

    @Autowired
    private VesselPositionRepository positionRepository;

    @Autowired
    private GeofenceZoneRepository geofenceRepository;

    @Autowired
    private AlertService alertService;

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    private final GeometryFactory geometryFactory = new GeometryFactory();

    /**
     * Updates vessel position and performs real-time analysis
     */
    @Async
    public void updateVesselPosition(Long vesselId, VesselPosition position) {
        try {
            Optional<Vessel> vesselOpt = vesselRepository.findById(vesselId);
            if (vesselOpt.isEmpty()) {
                logger.warn("Vessel not found: {}", vesselId);
                return;
            }

            Vessel vessel = vesselOpt.get();
            position.setVessel(vessel);
            position.setTimestamp(LocalDateTime.now());
            
            // Save position to database
            VesselPosition savedPosition = positionRepository.save(position);
            
            // Perform real-time analysis
            performRealTimeAnalysis(vessel, savedPosition);
            
            // Broadcast position update via WebSocket
            broadcastPositionUpdate(vessel, savedPosition);
            
            logger.debug("Updated position for vessel: {} at {}, {}", 
                vessel.getVesselName(), position.getLatitude(), position.getLongitude());

        } catch (Exception e) {
            logger.error("Error updating vessel position for vessel {}: {}", vesselId, e.getMessage(), e);
        }
    }

    /**
     * Performs real-time analysis on vessel position
     */
    private void performRealTimeAnalysis(Vessel vessel, VesselPosition position) {
        // Check for geofence violations
        checkGeofenceViolations(vessel, position);
        
        // Check for collision risks
        checkCollisionRisks(vessel, position);
        
        // Check for speed violations
        checkSpeedViolations(vessel, position);
        
        // Check for course deviations
        checkCourseDeviations(vessel, position);
    }

    /**
     * Checks if vessel has violated any geofence zones
     */
    private void checkGeofenceViolations(Vessel vessel, VesselPosition position) {
        try {
            Point vesselPoint = geometryFactory.createPoint(
                new Coordinate(position.getLongitude().doubleValue(), position.getLatitude().doubleValue())
            );

            List<GeofenceZone> activeZones = geofenceRepository.findByIsActiveTrue();
            
            for (GeofenceZone zone : activeZones) {
                if (isPointInZone(vesselPoint, zone)) {
                    // Check if this is a restricted zone
                    if (zone.getZoneType() == GeofenceZone.ZoneType.RESTRICTED ||
                        zone.getZoneType() == GeofenceZone.ZoneType.HAZARDOUS) {
                        alertService.createGeofenceViolationAlert(vessel, position, zone);
                        logger.warn("Geofence violation: Vessel {} entered {} zone: {}", 
                            vessel.getVesselName(), zone.getZoneType(), zone.getZoneName());
                    }
                }
            }
        } catch (Exception e) {
            logger.error("Error checking geofence violations: {}", e.getMessage(), e);
        }
    }

    /**
     * Checks for potential collision risks with other vessels
     */
    private void checkCollisionRisks(Vessel vessel, VesselPosition position) {
        try {
            // Get nearby vessels within collision risk distance
            double centerLat = position.getLatitude() != null ? position.getLatitude().doubleValue() : 0.0;
            double centerLon = position.getLongitude() != null ? position.getLongitude().doubleValue() : 0.0;

            List<Vessel> nearbyVessels = vesselRepository.findVesselsInRadius(
                centerLat,
                centerLon,
                COLLISION_RISK_DISTANCE_KM
            );

            for (Vessel nearbyVessel : nearbyVessels) {
                if (!nearbyVessel.getVesselId().equals(vessel.getVesselId())) {
                    VesselPosition nearbyPosition = getLatestPosition(nearbyVessel.getVesselId());
                    
                    if (nearbyPosition != null) {
                        double distance = calculateDistance(position, nearbyPosition);
                        
                        if (distance <= COLLISION_RISK_DISTANCE_KM) {
                            // Calculate if vessels are on collision course
                            if (isCollisionCourse(position, nearbyPosition)) {
                                alertService.createCollisionRiskAlert(vessel, nearbyVessel, distance);
                                logger.warn("Collision risk detected between {} and {} at distance: {} km", 
                                    vessel.getVesselName(), nearbyVessel.getVesselName(), distance);
                            }
                        }
                    }
                }
            }
        } catch (Exception e) {
            logger.error("Error checking collision risks: {}", e.getMessage(), e);
        }
    }

    /**
     * Checks for speed violations
     */
    private void checkSpeedViolations(Vessel vessel, VesselPosition position) {
        try {
            if (position.getSpeedKnots() != null && 
                position.getSpeedKnots().doubleValue() > HIGH_SPEED_THRESHOLD_KNOTS) {
                
                alertService.createSpeedViolationAlert(vessel, position);
                logger.warn("Speed violation: Vessel {} exceeding speed limit at {} knots", 
                    vessel.getVesselName(), position.getSpeedKnots());
            }
        } catch (Exception e) {
            logger.error("Error checking speed violations: {}", e.getMessage(), e);
        }
    }

    /**
     * Checks for significant course deviations
     */
    private void checkCourseDeviations(Vessel vessel, VesselPosition position) {
        try {
            // Get previous position to compare course
            VesselPosition previousPosition = positionRepository
                .findTopByVesselOrderByTimestampDesc(vessel)
                .orElse(null);
            
            if (previousPosition != null && 
                position.getCourseDegrees() != null && 
                previousPosition.getCourseDegrees() != null) {
                
                double courseDifference = Math.abs(
                    position.getCourseDegrees().doubleValue() - 
                    previousPosition.getCourseDegrees().doubleValue()
                );
                
                // Normalize to 0-180 range
                if (courseDifference > 180) {
                    courseDifference = 360 - courseDifference;
                }
                
                // Alert if course change is greater than 45 degrees
                if (courseDifference > 45.0) {
                    alertService.createCourseDeviationAlert(vessel, position, courseDifference);
                    logger.info("Significant course change detected for vessel {}: {} degrees", 
                        vessel.getVesselName(), courseDifference);
                }
            }
        } catch (Exception e) {
            logger.error("Error checking course deviations: {}", e.getMessage(), e);
        }
    }

    /**
     * Broadcasts position update via WebSocket
     */
    private void broadcastPositionUpdate(Vessel vessel, VesselPosition position) {
        try {
            VesselPositionUpdate update = new VesselPositionUpdate(
                vessel.getVesselId(),
                vessel.getVesselName(),
                vessel.getCallSign(),
                position.getLatitude() != null ? position.getLatitude().doubleValue() : null,
                position.getLongitude() != null ? position.getLongitude().doubleValue() : null,
                position.getSpeedKnots() != null ? position.getSpeedKnots().doubleValue() : null,
                position.getCourseDegrees() != null ? position.getCourseDegrees().doubleValue() : null,
                position.getHeadingDegrees() != null ? position.getHeadingDegrees().doubleValue() : null,
                position.getNavigationStatus() != null ? position.getNavigationStatus().getValue() : null,
                position.getTimestamp()
            );

            messagingTemplate.convertAndSend("/topic/vessel-positions", update);
        } catch (Exception e) {
            logger.error("Error broadcasting position update: {}", e.getMessage(), e);
        }
    }

    /**
     * Gets the latest position for a vessel
     */
    private VesselPosition getLatestPosition(Long vesselId) {
        Optional<Vessel> vessel = vesselRepository.findById(vesselId);
        return vessel.flatMap(v -> positionRepository.findTopByVesselOrderByTimestampDesc(v))
                      .orElse(null);
    }

    /**
     * Calculates distance between two positions using Haversine formula
     */
    private double calculateDistance(VesselPosition pos1, VesselPosition pos2) {
        final double R = 6371; // Earth's radius in kilometers

        double lat1Rad = Math.toRadians(pos1.getLatitude().doubleValue());
        double lat2Rad = Math.toRadians(pos2.getLatitude().doubleValue());
        double deltaLatRad = Math.toRadians(pos2.getLatitude().doubleValue() - pos1.getLatitude().doubleValue());
        double deltaLonRad = Math.toRadians(pos2.getLongitude().doubleValue() - pos1.getLongitude().doubleValue());

        double a = Math.sin(deltaLatRad / 2) * Math.sin(deltaLatRad / 2) +
                   Math.cos(lat1Rad) * Math.cos(lat2Rad) *
                   Math.sin(deltaLonRad / 2) * Math.sin(deltaLonRad / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c;
    }

    /**
     * Determines if two vessels are on a collision course
     */
    private boolean isCollisionCourse(VesselPosition pos1, VesselPosition pos2) {
        // Simplified collision course detection
        // In a real implementation, this would use more sophisticated algorithms
        // considering vessel speeds, courses, and closest point of approach (CPA)
        
        if (pos1.getCourseDegrees() == null || pos2.getCourseDegrees() == null ||
            pos1.getSpeedKnots() == null || pos2.getSpeedKnots() == null) {
            return false;
        }

        double course1 = pos1.getCourseDegrees().doubleValue();
        double course2 = pos2.getCourseDegrees().doubleValue();
        double speed1 = pos1.getSpeedKnots().doubleValue();
        double speed2 = pos2.getSpeedKnots().doubleValue();

        // Check if both vessels are moving
        if (speed1 < 1.0 || speed2 < 1.0) {
            return false;
        }

        // Calculate relative bearing and course difference
        double courseDiff = Math.abs(course1 - course2);
        if (courseDiff > 180) {
            courseDiff = 360 - courseDiff;
        }

        // If courses are nearly opposite (within 30 degrees), consider collision risk
        return courseDiff > 150 && courseDiff < 210;
    }

    /**
     * Checks if a point is within a geofence zone
     */
    private boolean isPointInZone(Point point, GeofenceZone zone) {
        try {
            // Parse coordinates from JSON and create polygon
            // This is a simplified implementation
            // In production, you'd parse the actual JSON coordinates
            return true; // Placeholder - implement actual geometry checking
        } catch (Exception e) {
            logger.error("Error checking point in zone: {}", e.getMessage(), e);
            return false;
        }
    }

    /**
     * DTO for WebSocket position updates
     */
    public static class VesselPositionUpdate {
        private Long vesselId;
        private String vesselName;
        private String callSign;
        private Double latitude;
        private Double longitude;
        private Double speedKnots;
        private Double courseDegrees;
        private Double headingDegrees;
        private String navigationStatus;
        private LocalDateTime timestamp;

        public VesselPositionUpdate(Long vesselId, String vesselName, String callSign,
                                  Double latitude, Double longitude, Double speedKnots,
                                  Double courseDegrees, Double headingDegrees,
                                  String navigationStatus, LocalDateTime timestamp) {
            this.vesselId = vesselId;
            this.vesselName = vesselName;
            this.callSign = callSign;
            this.latitude = latitude;
            this.longitude = longitude;
            this.speedKnots = speedKnots;
            this.courseDegrees = courseDegrees;
            this.headingDegrees = headingDegrees;
            this.navigationStatus = navigationStatus;
            this.timestamp = timestamp;
        }

        // Getters and setters
        public Long getVesselId() { return vesselId; }
        public void setVesselId(Long vesselId) { this.vesselId = vesselId; }
        
        public String getVesselName() { return vesselName; }
        public void setVesselName(String vesselName) { this.vesselName = vesselName; }
        
        public String getCallSign() { return callSign; }
        public void setCallSign(String callSign) { this.callSign = callSign; }
        
        public Double getLatitude() { return latitude; }
        public void setLatitude(Double latitude) { this.latitude = latitude; }
        
        public Double getLongitude() { return longitude; }
        public void setLongitude(Double longitude) { this.longitude = longitude; }
        
        public Double getSpeedKnots() { return speedKnots; }
        public void setSpeedKnots(Double speedKnots) { this.speedKnots = speedKnots; }
        
        public Double getCourseDegrees() { return courseDegrees; }
        public void setCourseDegrees(Double courseDegrees) { this.courseDegrees = courseDegrees; }
        
        public Double getHeadingDegrees() { return headingDegrees; }
        public void setHeadingDegrees(Double headingDegrees) { this.headingDegrees = headingDegrees; }
        
        public String getNavigationStatus() { return navigationStatus; }
        public void setNavigationStatus(String navigationStatus) { this.navigationStatus = navigationStatus; }
        
        public LocalDateTime getTimestamp() { return timestamp; }
        public void setTimestamp(LocalDateTime timestamp) { this.timestamp = timestamp; }
    }
}
