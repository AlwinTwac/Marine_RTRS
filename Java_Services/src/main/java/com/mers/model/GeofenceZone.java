package com.mers.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * GeofenceZone entity representing geographical boundaries and restricted areas
 */
@Entity
@Table(name = "geofence_zones", indexes = {
    @Index(name = "idx_zone_type", columnList = "zone_type"),
    @Index(name = "idx_active", columnList = "is_active")
})
public class GeofenceZone {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "zone_id")
    private Long zoneId;

    @Column(name = "zone_name", length = 100, nullable = false)
    private String zoneName;

    @Enumerated(EnumType.STRING)
    @Column(name = "zone_type", nullable = false)
    private ZoneType zoneType;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "coordinates", columnDefinition = "JSON", nullable = false)
    private String coordinates;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    @Column(name = "created_by")
    private Long createdBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // Constructors
    public GeofenceZone() {
        this.createdAt = LocalDateTime.now();
        this.isActive = true;
    }

    public GeofenceZone(String zoneName, ZoneType zoneType, String coordinates) {
        this();
        this.zoneName = zoneName;
        this.zoneType = zoneType;
        this.coordinates = coordinates;
    }

    // Lifecycle callbacks
    @PreUpdate
    public void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    // Getters and Setters
    public Long getZoneId() {
        return zoneId;
    }

    public void setZoneId(Long zoneId) {
        this.zoneId = zoneId;
    }

    public String getZoneName() {
        return zoneName;
    }

    public void setZoneName(String zoneName) {
        this.zoneName = zoneName;
    }

    public ZoneType getZoneType() {
        return zoneType;
    }

    public void setZoneType(ZoneType zoneType) {
        this.zoneType = zoneType;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getCoordinates() {
        return coordinates;
    }

    public void setCoordinates(String coordinates) {
        this.coordinates = coordinates;
    }

    public Boolean getIsActive() {
        return isActive;
    }

    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }

    public Long getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(Long createdBy) {
        this.createdBy = createdBy;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    // Utility methods
    public boolean isRestricted() {
        return zoneType == ZoneType.RESTRICTED || zoneType == ZoneType.HAZARDOUS;
    }

    @Override
    public String toString() {
        return String.format("GeofenceZone{id=%d, name='%s', type=%s, active=%s}", 
                           zoneId, zoneName, zoneType, isActive);
    }

    @Override
    public boolean equals(Object obj) {
        if (this == obj) return true;
        if (obj == null || getClass() != obj.getClass()) return false;
        GeofenceZone that = (GeofenceZone) obj;
        return zoneId != null && zoneId.equals(that.zoneId);
    }

    @Override
    public int hashCode() {
        return zoneId != null ? zoneId.hashCode() : 0;
    }

    // Zone Type Enum
    public enum ZoneType {
        RESTRICTED("restricted"),
        HAZARDOUS("hazardous"),
        PORT("port"),
        ANCHORAGE("anchorage"),
        TRAFFIC_SEPARATION("traffic_separation"),
        MILITARY("military");

        private final String value;

        ZoneType(String value) {
            this.value = value;
        }

        public String getValue() {
            return value;
        }

        public static ZoneType fromString(String value) {
            for (ZoneType type : ZoneType.values()) {
                if (type.value.equalsIgnoreCase(value)) {
                    return type;
                }
            }
            return RESTRICTED;
        }
    }
}
