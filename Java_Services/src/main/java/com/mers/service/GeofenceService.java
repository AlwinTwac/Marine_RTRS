package com.mers.service;

import com.mers.model.GeofenceZone;
import com.mers.model.Vessel;
import com.mers.model.VesselPosition;
import com.mers.repository.GeofenceZoneRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.locationtech.jts.geom.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Service for managing geofence zones and checking vessel violations
 */
@Service
@Transactional
public class GeofenceService {

    private static final Logger logger = LoggerFactory.getLogger(GeofenceService.class);

    @Autowired
    private GeofenceZoneRepository geofenceRepository;

    @Autowired
    private AlertService alertService;

    private final GeometryFactory geometryFactory = new GeometryFactory();
    private final ObjectMapper objectMapper = new ObjectMapper();

    /**
     * Create a new geofence zone
     */
    public GeofenceZone createGeofence(String name, String type, String description, List<Coordinate> coordinates) {
        try {
            GeofenceZone geofence = new GeofenceZone();
            geofence.setZoneName(name);
            geofence.setZoneType(GeofenceZone.ZoneType.fromString(type));
            geofence.setDescription(description);
            geofence.setIsActive(true);
            geofence.setCreatedAt(LocalDateTime.now());

            // Convert coordinates to JSON
            String coordinatesJson = coordinatesToJson(coordinates);
            geofence.setCoordinates(coordinatesJson);

            return geofenceRepository.save(geofence);

        } catch (Exception e) {
            logger.error("Error creating geofence: {}", e.getMessage(), e);
            throw new RuntimeException("Failed to create geofence", e);
        }
    }

    /**
     * Create a circular geofence zone
     */
    public GeofenceZone createCircularGeofence(String name, String type, String description, 
                                             double centerLat, double centerLon, double radiusKm) {
        try {
            // Generate circle coordinates (approximation with polygon)
            List<Coordinate> coordinates = generateCircleCoordinates(centerLat, centerLon, radiusKm, 32);
            return createGeofence(name, type, description, coordinates);

        } catch (Exception e) {
            logger.error("Error creating circular geofence: {}", e.getMessage(), e);
            throw new RuntimeException("Failed to create circular geofence", e);
        }
    }

    /**
     * Create a rectangular geofence zone
     */
    public GeofenceZone createRectangularGeofence(String name, String type, String description,
                                                double minLat, double minLon, double maxLat, double maxLon) {
        try {
            List<Coordinate> coordinates = new ArrayList<>();
            coordinates.add(new Coordinate(minLon, minLat));
            coordinates.add(new Coordinate(maxLon, minLat));
            coordinates.add(new Coordinate(maxLon, maxLat));
            coordinates.add(new Coordinate(minLon, maxLat));
            coordinates.add(new Coordinate(minLon, minLat)); // Close the polygon

            return createGeofence(name, type, description, coordinates);

        } catch (Exception e) {
            logger.error("Error creating rectangular geofence: {}", e.getMessage(), e);
            throw new RuntimeException("Failed to create rectangular geofence", e);
        }
    }

    /**
     * Update an existing geofence zone
     */
    public GeofenceZone updateGeofence(Long geofenceId, String name, String type, String description, 
                                     List<Coordinate> coordinates) {
        try {
            GeofenceZone geofence = geofenceRepository.findById(geofenceId)
                .orElseThrow(() -> new RuntimeException("Geofence not found"));

            geofence.setZoneName(name);
            geofence.setZoneType(GeofenceZone.ZoneType.fromString(type));
            geofence.setDescription(description);
            geofence.setUpdatedAt(LocalDateTime.now());

            if (coordinates != null && !coordinates.isEmpty()) {
                String coordinatesJson = coordinatesToJson(coordinates);
                geofence.setCoordinates(coordinatesJson);
            }

            return geofenceRepository.save(geofence);

        } catch (Exception e) {
            logger.error("Error updating geofence: {}", e.getMessage(), e);
            throw new RuntimeException("Failed to update geofence", e);
        }
    }

    /**
     * Delete a geofence zone (soft delete)
     */
    public void deleteGeofence(Long geofenceId) {
        try {
            GeofenceZone geofence = geofenceRepository.findById(geofenceId)
                .orElseThrow(() -> new RuntimeException("Geofence not found"));

            geofence.setIsActive(false);
            geofence.setUpdatedAt(LocalDateTime.now());
            geofenceRepository.save(geofence);

            logger.info("Geofence {} deleted (deactivated)", geofence.getZoneName());

        } catch (Exception e) {
            logger.error("Error deleting geofence: {}", e.getMessage(), e);
            throw new RuntimeException("Failed to delete geofence", e);
        }
    }

    /**
     * Get all active geofence zones
     */
    public List<GeofenceZone> getAllActiveGeofences() {
        return geofenceRepository.findByIsActiveTrue();
    }
    /**
     * Get geofence zones by type
     */
    public List<GeofenceZone> getGeofencesByType(String type) {
        GeofenceZone.ZoneType zoneType = GeofenceZone.ZoneType.fromString(type);
        return geofenceRepository.findByZoneTypeAndIsActiveTrue(zoneType);
    }

    /**
     * Check if a vessel position violates any geofence zones
     */
    public List<GeofenceViolation> checkGeofenceViolations(Vessel vessel, VesselPosition position) {
        List<GeofenceViolation> violations = new ArrayList<>();

        try {
            Point vesselPoint = geometryFactory.createPoint(
                new Coordinate(position.getLongitude().doubleValue(), position.getLatitude().doubleValue())
            );

            List<GeofenceZone> activeZones = getAllActiveGeofences();

            for (GeofenceZone zone : activeZones) {
                if (isPointInGeofence(vesselPoint, zone)) {
                    GeofenceViolation violation = new GeofenceViolation();
                    violation.setVessel(vessel);
                    violation.setGeofence(zone);
                    violation.setPosition(position);
                    violation.setViolationType(determineViolationType(zone, vessel));

                    violations.add(violation);

                    // Create alert for restricted or hazardous zones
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

        return violations;
    }
    /**
     * Check if a point is within a geofence zone
     */
    public boolean isPointInGeofence(Point point, GeofenceZone geofence) {
        try {
            Polygon polygon = createPolygonFromGeofence(geofence);
            return polygon != null && polygon.contains(point);

        } catch (Exception e) {
            logger.error("Error checking point in geofence: {}", e.getMessage(), e);
            return false;
        }
    }

    /**
     * Get vessels currently within a geofence zone
     */
    public List<Vessel> getVesselsInGeofence(Long geofenceId) {
        // This would require a more complex query joining with current vessel positions
        // For now, return empty list - implement based on your specific requirements
        return new ArrayList<>();
    }

    /**
     * Get geofence zones that contain a specific point
     */
    public List<GeofenceZone> getGeofencesContainingPoint(double latitude, double longitude) {
        List<GeofenceZone> containingZones = new ArrayList<>();

        try {
            Point point = geometryFactory.createPoint(new Coordinate(longitude, latitude));
            List<GeofenceZone> activeZones = getAllActiveGeofences();

            for (GeofenceZone zone : activeZones) {
                if (isPointInGeofence(point, zone)) {
                    containingZones.add(zone);
                }
            }

        } catch (Exception e) {
            logger.error("Error finding geofences containing point: {}", e.getMessage(), e);
        }

        return containingZones;
    }

    /**
     * Create a polygon geometry from geofence coordinates
     */
    private Polygon createPolygonFromGeofence(GeofenceZone geofence) {
        try {
            List<Coordinate> coordinates = jsonToCoordinates(geofence.getCoordinates());
            if (coordinates.size() < 4) {
                logger.warn("Geofence {} has insufficient coordinates", geofence.getZoneName());
                return null;
            }

            // Ensure the polygon is closed
            if (!coordinates.get(0).equals(coordinates.get(coordinates.size() - 1))) {
                coordinates.add(new Coordinate(coordinates.get(0)));
            }

            Coordinate[] coordArray = coordinates.toArray(new Coordinate[0]);
            LinearRing shell = geometryFactory.createLinearRing(coordArray);
            return geometryFactory.createPolygon(shell);

        } catch (Exception e) {
            logger.error("Error creating polygon from geofence: {}", e.getMessage(), e);
            return null;
        }
    }

    /**
     * Convert coordinates list to JSON string
     */
    private String coordinatesToJson(List<Coordinate> coordinates) {
        try {
            List<List<Double>> coordList = new ArrayList<>();
            for (Coordinate coord : coordinates) {
                List<Double> point = new ArrayList<>();
                point.add(coord.x); // longitude
                point.add(coord.y); // latitude
                coordList.add(point);
            }
            return objectMapper.writeValueAsString(coordList);

        } catch (Exception e) {
            logger.error("Error converting coordinates to JSON: {}", e.getMessage(), e);
            throw new RuntimeException("Failed to convert coordinates to JSON", e);
        }
    }

    /**
     * Convert JSON string to coordinates list
     */
    private List<Coordinate> jsonToCoordinates(String coordinatesJson) {
        try {
            JsonNode root = objectMapper.readTree(coordinatesJson);
            List<Coordinate> coordinates = new ArrayList<>();

            if (root.isArray()) {
                for (JsonNode coordNode : root) {
                    if (coordNode.isArray() && coordNode.size() >= 2) {
                        double lon = coordNode.get(0).asDouble();
                        double lat = coordNode.get(1).asDouble();
                        coordinates.add(new Coordinate(lon, lat));
                    }
                }
            }

            return coordinates;

        } catch (Exception e) {
            logger.error("Error converting JSON to coordinates: {}", e.getMessage(), e);
            return new ArrayList<>();
        }
    }

    /**
     * Generate coordinates for a circular geofence
     */
    private List<Coordinate> generateCircleCoordinates(double centerLat, double centerLon, double radiusKm, int numPoints) {
        List<Coordinate> coordinates = new ArrayList<>();
        
        // Convert radius from km to degrees (approximate)
        double radiusDeg = radiusKm / 111.32; // 1 degree ≈ 111.32 km

        for (int i = 0; i <= numPoints; i++) {
            double angle = 2 * Math.PI * i / numPoints;
            double lat = centerLat + radiusDeg * Math.cos(angle);
            double lon = centerLon + radiusDeg * Math.sin(angle) / Math.cos(Math.toRadians(centerLat));
            coordinates.add(new Coordinate(lon, lat));
        }

        return coordinates;
    }

    /**
     * Determine the type of violation based on zone and vessel
     */
    private String determineViolationType(GeofenceZone zone, Vessel vessel) {
        switch (zone.getZoneType()) {
            case RESTRICTED:
                return "UNAUTHORIZED_ENTRY";
            case HAZARDOUS:
                return "HAZARD_ZONE_ENTRY";
            case PORT:
                return "PORT_AREA_ENTRY";
            case ANCHORAGE:
                return "ANCHORAGE_AREA_ENTRY";
            case TRAFFIC_SEPARATION:
                return "TRAFFIC_VIOLATION";
            case MILITARY:
                return "MILITARY_ZONE_ENTRY";
            default:
                return "ZONE_ENTRY";
        }
    }

    /**
     * Validate geofence coordinates
     */
    public boolean validateGeofenceCoordinates(List<Coordinate> coordinates) {
        if (coordinates == null || coordinates.size() < 3) {
            return false;
        }

        // Check for valid latitude/longitude ranges
        for (Coordinate coord : coordinates) {
            if (coord.y < -90 || coord.y > 90 || coord.x < -180 || coord.x > 180) {
                return false;
            }
        }

        // Check if polygon is self-intersecting (basic check)
        try {
            Coordinate[] coordArray = coordinates.toArray(new Coordinate[0]);
            LinearRing ring = geometryFactory.createLinearRing(coordArray);
            Polygon polygon = geometryFactory.createPolygon(ring);
            return polygon.isValid();

        } catch (Exception e) {
            return false;
        }
    }

    /**
     * Calculate the area of a geofence in square kilometers
     */
    public double calculateGeofenceArea(GeofenceZone geofence) {
        try {
            Polygon polygon = createPolygonFromGeofence(geofence);
            if (polygon != null) {
                // This is a simplified calculation - for accurate area calculation,
                // you would need to use a proper projection
                return polygon.getArea() * 12364.0; // Rough conversion factor
            }
        } catch (Exception e) {
            logger.error("Error calculating geofence area: {}", e.getMessage(), e);
        }
        return 0.0;
    }

    /**
     * Inner class for geofence violations
     */
    public static class GeofenceViolation {
        private Vessel vessel;
        private GeofenceZone geofence;
        private VesselPosition position;
        private LocalDateTime violationTime;
        private String violationType;

        // Getters and setters
        public Vessel getVessel() { return vessel; }
        public void setVessel(Vessel vessel) { this.vessel = vessel; }

        public GeofenceZone getGeofence() { return geofence; }
        public void setGeofence(GeofenceZone geofence) { this.geofence = geofence; }

        public VesselPosition getPosition() { return position; }
        public void setPosition(VesselPosition position) { this.position = position; }

        public LocalDateTime getViolationTime() { return violationTime; }
        public void setViolationTime(LocalDateTime violationTime) { this.violationTime = violationTime; }

        public String getViolationType() { return violationType; }
        public void setViolationType(String violationType) { this.violationType = violationType; }
    }
}
