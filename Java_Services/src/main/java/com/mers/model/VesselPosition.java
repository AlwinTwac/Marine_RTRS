package com.mers.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * VesselPosition entity representing vessel position data
 */
@Entity
@Table(name = "vessel_positions", indexes = {
    @Index(name = "idx_vessel_timestamp", columnList = "vessel_id, timestamp"),
    @Index(name = "idx_position", columnList = "latitude, longitude"),
    @Index(name = "idx_timestamp", columnList = "timestamp")
})
public class VesselPosition {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "position_id")
    private Long positionId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vessel_id", nullable = false)
    private Vessel vessel;

    @Column(name = "latitude", precision = 10, scale = 8, nullable = false)
    private BigDecimal latitude;

    @Column(name = "longitude", precision = 11, scale = 8, nullable = false)
    private BigDecimal longitude;

    @Column(name = "speed_knots", precision = 5, scale = 2)
    private BigDecimal speedKnots;

    @Column(name = "course_degrees", precision = 5, scale = 2)
    private BigDecimal courseDegrees;

    @Column(name = "heading_degrees", precision = 5, scale = 2)
    private BigDecimal headingDegrees;

    @Enumerated(EnumType.STRING)
    @Column(name = "navigation_status")
    private NavigationStatus navigationStatus = NavigationStatus.UNDER_WAY;

    @Column(name = "timestamp", nullable = false)
    private LocalDateTime timestamp;

    @Enumerated(EnumType.STRING)
    @Column(name = "data_source")
    private DataSource dataSource = DataSource.GPS;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    // Constructors
    public VesselPosition() {
        this.createdAt = LocalDateTime.now();
        this.timestamp = LocalDateTime.now();
    }

    public VesselPosition(Vessel vessel, BigDecimal latitude, BigDecimal longitude) {
        this();
        this.vessel = vessel;
        this.latitude = latitude;
        this.longitude = longitude;
    }

    // Getters and Setters
    public Long getPositionId() {
        return positionId;
    }

    public void setPositionId(Long positionId) {
        this.positionId = positionId;
    }

    public Vessel getVessel() {
        return vessel;
    }

    public void setVessel(Vessel vessel) {
        this.vessel = vessel;
    }

    public BigDecimal getLatitude() {
        return latitude;
    }

    public void setLatitude(BigDecimal latitude) {
        this.latitude = latitude;
    }

    public BigDecimal getLongitude() {
        return longitude;
    }

    public void setLongitude(BigDecimal longitude) {
        this.longitude = longitude;
    }

    public BigDecimal getSpeedKnots() {
        return speedKnots;
    }

    public void setSpeedKnots(BigDecimal speedKnots) {
        this.speedKnots = speedKnots;
    }

    public BigDecimal getCourseDegrees() {
        return courseDegrees;
    }

    public void setCourseDegrees(BigDecimal courseDegrees) {
        this.courseDegrees = courseDegrees;
    }

    public BigDecimal getHeadingDegrees() {
        return headingDegrees;
    }

    public void setHeadingDegrees(BigDecimal headingDegrees) {
        this.headingDegrees = headingDegrees;
    }

    public NavigationStatus getNavigationStatus() {
        return navigationStatus;
    }

    public void setNavigationStatus(NavigationStatus navigationStatus) {
        this.navigationStatus = navigationStatus;
    }

    public LocalDateTime getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(LocalDateTime timestamp) {
        this.timestamp = timestamp;
    }

    public DataSource getDataSource() {
        return dataSource;
    }

    public void setDataSource(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    // Utility methods
    public double getDistanceFrom(VesselPosition other) {
        return calculateDistance(
            this.latitude.doubleValue(), this.longitude.doubleValue(),
            other.latitude.doubleValue(), other.longitude.doubleValue()
        );
    }

    public double getBearingTo(VesselPosition other) {
        return calculateBearing(
            this.latitude.doubleValue(), this.longitude.doubleValue(),
            other.latitude.doubleValue(), other.longitude.doubleValue()
        );
    }

    private static double calculateDistance(double lat1, double lon1, double lat2, double lon2) {
        final double R = 6371; // Earth's radius in kilometers

        double lat1Rad = Math.toRadians(lat1);
        double lat2Rad = Math.toRadians(lat2);
        double deltaLatRad = Math.toRadians(lat2 - lat1);
        double deltaLonRad = Math.toRadians(lon2 - lon1);

        double a = Math.sin(deltaLatRad / 2) * Math.sin(deltaLatRad / 2) +
                   Math.cos(lat1Rad) * Math.cos(lat2Rad) *
                   Math.sin(deltaLonRad / 2) * Math.sin(deltaLonRad / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c;
    }

    private static double calculateBearing(double lat1, double lon1, double lat2, double lon2) {
        double lat1Rad = Math.toRadians(lat1);
        double lat2Rad = Math.toRadians(lat2);
        double deltaLonRad = Math.toRadians(lon2 - lon1);

        double y = Math.sin(deltaLonRad) * Math.cos(lat2Rad);
        double x = Math.cos(lat1Rad) * Math.sin(lat2Rad) - 
                   Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(deltaLonRad);

        double bearing = Math.atan2(y, x) * 180 / Math.PI;
        return (bearing + 360) % 360;
    }

    @Override
    public String toString() {
        return String.format("VesselPosition{id=%d, vessel=%s, lat=%f, lon=%f, timestamp=%s}", 
                           positionId, vessel != null ? vessel.getVesselName() : "null", 
                           latitude, longitude, timestamp);
    }

    // Navigation Status Enum
    public enum NavigationStatus {
        UNDER_WAY("under_way"),
        ANCHORED("anchored"),
        NOT_UNDER_COMMAND("not_under_command"),
        RESTRICTED_MANEUVERABILITY("restricted_maneuverability"),
        CONSTRAINED_BY_DRAFT("constrained_by_draft"),
        MOORED("moored"),
        AGROUND("aground"),
        FISHING("fishing"),
        UNDER_WAY_SAILING("under_way_sailing");

        private final String value;

        NavigationStatus(String value) {
            this.value = value;
        }

        public String getValue() {
            return value;
        }

        public static NavigationStatus fromString(String value) {
            for (NavigationStatus status : NavigationStatus.values()) {
                if (status.value.equalsIgnoreCase(value)) {
                    return status;
                }
            }
            return UNDER_WAY;
        }
    }

    // Data Source Enum
    public enum DataSource {
        GPS("gps"),
        AIS("ais"),
        MANUAL("manual");

        private final String value;

        DataSource(String value) {
            this.value = value;
        }

        public String getValue() {
            return value;
        }

        public static DataSource fromString(String value) {
            for (DataSource source : DataSource.values()) {
                if (source.value.equalsIgnoreCase(value)) {
                    return source;
                }
            }
            return GPS;
        }
    }
}
