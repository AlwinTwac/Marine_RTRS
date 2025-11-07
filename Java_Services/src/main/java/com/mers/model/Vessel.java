package com.mers.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Vessel entity representing maritime vessels in the system
 */
@Entity
@Table(name = "vessels")
public class Vessel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "vessel_id")
    private Long vesselId;

    @Column(name = "imo_number", length = 20, unique = true)
    private String imoNumber;

    @Column(name = "vessel_name", length = 100, nullable = false)
    private String vesselName;

    @Column(name = "call_sign", length = 20, nullable = false)
    private String callSign;

    @Column(name = "mmsi", length = 20, unique = true)
    private String mmsi;

    @Enumerated(EnumType.STRING)
    @Column(name = "vessel_type", nullable = false)
    private VesselType vesselType;

    @Column(name = "flag_state", length = 50)
    private String flagState;

    @Column(name = "gross_tonnage", precision = 10, scale = 2)
    private BigDecimal grossTonnage;

    @Column(name = "length", precision = 8, scale = 2)
    private BigDecimal length;

    @Column(name = "beam", precision = 8, scale = 2)
    private BigDecimal beam;

    @Column(name = "draft", precision = 6, scale = 2)
    private BigDecimal draft;

    @Column(name = "owner_company", length = 100)
    private String ownerCompany;

    @Column(name = "captain_name", length = 100)
    private String captainName;

    @Column(name = "emergency_contact", length = 20)
    private String emergencyContact;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    // Relationships
    @OneToMany(mappedBy = "vessel", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<VesselPosition> positions;

    // Constructors
    public Vessel() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        this.isActive = true;
    }

    public Vessel(String vesselName, String callSign, VesselType vesselType) {
        this();
        this.vesselName = vesselName;
        this.callSign = callSign;
        this.vesselType = vesselType;
    }

    // Lifecycle callbacks
    @PreUpdate
    public void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    // Getters and Setters
    public Long getVesselId() {
        return vesselId;
    }

    public void setVesselId(Long vesselId) {
        this.vesselId = vesselId;
    }

    public String getImoNumber() {
        return imoNumber;
    }

    public void setImoNumber(String imoNumber) {
        this.imoNumber = imoNumber;
    }

    public String getVesselName() {
        return vesselName;
    }

    public void setVesselName(String vesselName) {
        this.vesselName = vesselName;
    }

    public String getCallSign() {
        return callSign;
    }

    public void setCallSign(String callSign) {
        this.callSign = callSign;
    }

    public String getMmsi() {
        return mmsi;
    }

    public void setMmsi(String mmsi) {
        this.mmsi = mmsi;
    }

    public VesselType getVesselType() {
        return vesselType;
    }

    public void setVesselType(VesselType vesselType) {
        this.vesselType = vesselType;
    }

    public String getFlagState() {
        return flagState;
    }

    public void setFlagState(String flagState) {
        this.flagState = flagState;
    }

    public BigDecimal getGrossTonnage() {
        return grossTonnage;
    }

    public void setGrossTonnage(BigDecimal grossTonnage) {
        this.grossTonnage = grossTonnage;
    }

    public BigDecimal getLength() {
        return length;
    }

    public void setLength(BigDecimal length) {
        this.length = length;
    }

    public BigDecimal getBeam() {
        return beam;
    }

    public void setBeam(BigDecimal beam) {
        this.beam = beam;
    }

    public BigDecimal getDraft() {
        return draft;
    }

    public void setDraft(BigDecimal draft) {
        this.draft = draft;
    }

    public String getOwnerCompany() {
        return ownerCompany;
    }

    public void setOwnerCompany(String ownerCompany) {
        this.ownerCompany = ownerCompany;
    }

    public String getCaptainName() {
        return captainName;
    }

    public void setCaptainName(String captainName) {
        this.captainName = captainName;
    }

    public String getEmergencyContact() {
        return emergencyContact;
    }

    public void setEmergencyContact(String emergencyContact) {
        this.emergencyContact = emergencyContact;
    }

    public Boolean getIsActive() {
        return isActive;
    }

    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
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

    public List<VesselPosition> getPositions() {
        return positions;
    }

    public void setPositions(List<VesselPosition> positions) {
        this.positions = positions;
    }

    // Utility methods
    @Override
    public String toString() {
        return String.format("Vessel{id=%d, name='%s', callSign='%s', mmsi='%s'}", 
                           vesselId, vesselName, callSign, mmsi);
    }

    @Override
    public boolean equals(Object obj) {
        if (this == obj) return true;
        if (obj == null || getClass() != obj.getClass()) return false;
        Vessel vessel = (Vessel) obj;
        return vesselId != null && vesselId.equals(vessel.vesselId);
    }

    @Override
    public int hashCode() {
        return vesselId != null ? vesselId.hashCode() : 0;
    }

    // Vessel Type Enum
    public enum VesselType {
        CARGO("cargo"),
        PASSENGER("passenger"),
        TANKER("tanker"),
        FISHING("fishing"),
        MILITARY("military"),
        PLEASURE("pleasure"),
        OTHER("other");

        private final String value;

        VesselType(String value) {
            this.value = value;
        }

        public String getValue() {
            return value;
        }

        public static VesselType fromString(String value) {
            for (VesselType type : VesselType.values()) {
                if (type.value.equalsIgnoreCase(value)) {
                    return type;
                }
            }
            return OTHER;
        }
    }
}
