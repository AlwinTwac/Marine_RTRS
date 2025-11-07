package com.mers.service;

import com.mers.model.Vessel;
import com.mers.model.VesselPosition;
import com.mers.repository.VesselRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * Service for integrating with AIS (Automatic Identification System) data providers
 * Fetches real-time vessel position data from external AIS APIs
 */
@Service
public class AISIntegrationService {

    private static final Logger logger = LoggerFactory.getLogger(AISIntegrationService.class);

    @Value("${mers.ais.api.url:https://api.aisstream.io/v0}")
    private String aisApiUrl;

    @Value("${mers.ais.api.key:}")
    private String aisApiKey;

    @Value("${mers.ais.enabled:false}")
    private boolean aisEnabled;

    @Value("${mers.ais.update.interval:300000}") // 5 minutes default
    private long updateInterval;

    @Autowired
    private VesselRepository vesselRepository;

    @Autowired
    private VesselTrackingService vesselTrackingService;

    @Autowired
    private RestTemplate restTemplate;

    private final ObjectMapper objectMapper = new ObjectMapper();

    /**
     * Scheduled task to fetch AIS data for all tracked vessels
     * Runs every 5 minutes by default
     */
    @Scheduled(fixedDelayString = "${mers.ais.update.interval:300000}")
    public void fetchAISDataForAllVessels() {
        if (!aisEnabled || aisApiKey.isEmpty()) {
            logger.debug("AIS integration disabled or API key not configured");
            return;
        }

        try {
            logger.info("Starting AIS data fetch for all vessels");
            
            List<Vessel> activeVessels = vesselRepository.findByIsActiveTrue();
            int updatedCount = 0;
            int errorCount = 0;

            for (Vessel vessel : activeVessels) {
                try {
                    if (vessel.getMmsi() != null && !vessel.getMmsi().isEmpty()) {
                        VesselPosition position = fetchAISDataForVessel(vessel.getMmsi());
                        if (position != null) {
                            vesselTrackingService.updateVesselPosition(vessel.getVesselId(), position);
                            updatedCount++;
                        }
                    }
                    
                    // Small delay to avoid rate limiting
                    Thread.sleep(100);
                    
                } catch (Exception e) {
                    logger.error("Error fetching AIS data for vessel {}: {}", vessel.getVesselName(), e.getMessage());
                    errorCount++;
                }
            }

            logger.info("AIS data fetch completed. Updated: {}, Errors: {}", updatedCount, errorCount);

        } catch (Exception e) {
            logger.error("Error in scheduled AIS data fetch: {}", e.getMessage(), e);
        }
    }

    /**
     * Fetch AIS data for a specific vessel by MMSI
     */
    public VesselPosition fetchAISDataForVessel(String mmsi) {
        if (!aisEnabled || aisApiKey.isEmpty()) {
            return null;
        }

        try {
            String url = String.format("%s/vessels/%s/latest-position", aisApiUrl, mmsi);
            
            HttpHeaders headers = new HttpHeaders();
            headers.set("Authorization", "Bearer " + aisApiKey);
            headers.set("Accept", "application/json");
            
            HttpEntity<String> entity = new HttpEntity<>(headers);
            
            ResponseEntity<String> response = restTemplate.exchange(
                url, HttpMethod.GET, entity, String.class
            );

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                return parseAISResponse(response.getBody());
            }

        } catch (Exception e) {
            logger.error("Error fetching AIS data for MMSI {}: {}", mmsi, e.getMessage());
        }

        return null;
    }

    /**
     * Parse AIS API response and convert to VesselPosition
     */
    private VesselPosition parseAISResponse(String jsonResponse) {
        try {
            JsonNode root = objectMapper.readTree(jsonResponse);
            JsonNode data = root.get("data");
            
            if (data == null || data.isNull()) {
                return null;
            }

            VesselPosition position = new VesselPosition();
            
            // Extract position data
            if (data.has("latitude") && data.has("longitude")) {
                position.setLatitude(BigDecimal.valueOf(data.get("latitude").asDouble()));
                position.setLongitude(BigDecimal.valueOf(data.get("longitude").asDouble()));
            } else {
                return null; // Position data is required
            }

            // Extract optional fields
            if (data.has("speed_over_ground")) {
                double speedMs = data.get("speed_over_ground").asDouble();
                // Convert m/s to knots (1 m/s = 1.94384 knots)
                position.setSpeedKnots(BigDecimal.valueOf(speedMs * 1.94384));
            }

            if (data.has("course_over_ground")) {
                position.setCourseDegrees(BigDecimal.valueOf(data.get("course_over_ground").asDouble()));
            }

            if (data.has("true_heading")) {
                position.setHeadingDegrees(BigDecimal.valueOf(data.get("true_heading").asDouble()));
            }

            if (data.has("navigation_status")) {
                String navStatus = mapAISNavigationStatus(data.get("navigation_status").asInt());
                position.setNavigationStatus(VesselPosition.NavigationStatus.fromString(navStatus));
            }

            // Set timestamp
            if (data.has("timestamp")) {
                String timestampStr = data.get("timestamp").asText();
                position.setTimestamp(LocalDateTime.parse(timestampStr, DateTimeFormatter.ISO_DATE_TIME));
            } else {
                position.setTimestamp(LocalDateTime.now());
            }

            position.setDataSource(VesselPosition.DataSource.AIS);
            
            return position;

        } catch (Exception e) {
            logger.error("Error parsing AIS response: {}", e.getMessage());
            return null;
        }
    }

    /**
     * Map AIS navigation status codes to our internal status strings
     */
    private String mapAISNavigationStatus(int aisStatus) {
        switch (aisStatus) {
            case 0: return "under_way";
            case 1: return "anchored";
            case 2: return "not_under_command";
            case 3: return "restricted_maneuverability";
            case 4: return "constrained_by_draft";
            case 5: return "moored";
            case 6: return "aground";
            case 7: return "fishing";
            case 8: return "under_way_sailing";
            case 15: return "undefined";
            default: return "under_way";
        }
    }

    /**
     * Fetch AIS data for vessels in a specific area
     */
    public List<VesselPosition> fetchAISDataInArea(double minLat, double minLon, double maxLat, double maxLon) {
        if (!aisEnabled || aisApiKey.isEmpty()) {
            return new ArrayList<>();
        }

        try {
            String url = String.format("%s/vessels/area?min_lat=%f&min_lon=%f&max_lat=%f&max_lon=%f", 
                aisApiUrl, minLat, minLon, maxLat, maxLon);
            
            HttpHeaders headers = new HttpHeaders();
            headers.set("Authorization", "Bearer " + aisApiKey);
            headers.set("Accept", "application/json");
            
            HttpEntity<String> entity = new HttpEntity<>(headers);
            
            ResponseEntity<String> response = restTemplate.exchange(
                url, HttpMethod.GET, entity, String.class
            );

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                return parseAISAreaResponse(response.getBody());
            }

        } catch (Exception e) {
            logger.error("Error fetching AIS data for area: {}", e.getMessage());
        }

        return new ArrayList<>();
    }

    /**
     * Parse AIS area response containing multiple vessels
     */
    private List<VesselPosition> parseAISAreaResponse(String jsonResponse) {
        List<VesselPosition> positions = new ArrayList<>();
        
        try {
            JsonNode root = objectMapper.readTree(jsonResponse);
            JsonNode data = root.get("data");
            
            if (data != null && data.isArray()) {
                for (JsonNode vesselData : data) {
                    VesselPosition position = parseAISVesselData(vesselData);
                    if (position != null) {
                        positions.add(position);
                    }
                }
            }

        } catch (Exception e) {
            logger.error("Error parsing AIS area response: {}", e.getMessage());
        }

        return positions;
    }

    /**
     * Parse individual vessel data from AIS response
     */
    private VesselPosition parseAISVesselData(JsonNode vesselData) {
        try {
            // Find or create vessel by MMSI
            String mmsi = vesselData.get("mmsi").asText();
            Optional<Vessel> vesselOpt = vesselRepository.findByMmsi(mmsi);
            
            if (vesselOpt.isEmpty()) {
                // Create new vessel if not exists
                Vessel newVessel = createVesselFromAISData(vesselData);
                if (newVessel != null) {
                    vesselRepository.save(newVessel);
                    vesselOpt = Optional.of(newVessel);
                }
            }

            if (vesselOpt.isPresent()) {
                VesselPosition position = new VesselPosition();
                position.setVessel(vesselOpt.get());
                
                // Parse position data (same as parseAISResponse)
                if (vesselData.has("latitude") && vesselData.has("longitude")) {
                    position.setLatitude(BigDecimal.valueOf(vesselData.get("latitude").asDouble()));
                    position.setLongitude(BigDecimal.valueOf(vesselData.get("longitude").asDouble()));
                } else {
                    return null;
                }

                // Set other fields...
                if (vesselData.has("speed_over_ground")) {
                    double speedMs = vesselData.get("speed_over_ground").asDouble();
                    position.setSpeedKnots(BigDecimal.valueOf(speedMs * 1.94384));
                }

                if (vesselData.has("course_over_ground")) {
                    position.setCourseDegrees(BigDecimal.valueOf(vesselData.get("course_over_ground").asDouble()));
                }

                if (vesselData.has("true_heading")) {
                    position.setHeadingDegrees(BigDecimal.valueOf(vesselData.get("true_heading").asDouble()));
                }

                if (vesselData.has("navigation_status")) {
                    String navStatus = mapAISNavigationStatus(vesselData.get("navigation_status").asInt());
                    position.setNavigationStatus(VesselPosition.NavigationStatus.fromString(navStatus));
                }

                position.setTimestamp(LocalDateTime.now());
                position.setDataSource(VesselPosition.DataSource.AIS);
                
                return position;
            }

        } catch (Exception e) {
            logger.error("Error parsing AIS vessel data: {}", e.getMessage());
        }

        return null;
    }

    /**
     * Create a new vessel from AIS data
     */
    private Vessel createVesselFromAISData(JsonNode aisData) {
        try {
            Vessel vessel = new Vessel();
            
            vessel.setMmsi(aisData.get("mmsi").asText());
            
            if (aisData.has("vessel_name")) {
                vessel.setVesselName(aisData.get("vessel_name").asText());
            } else {
                vessel.setVesselName("Unknown Vessel - " + vessel.getMmsi());
            }

            if (aisData.has("call_sign")) {
                vessel.setCallSign(aisData.get("call_sign").asText());
            }

            if (aisData.has("imo_number")) {
                vessel.setImoNumber(aisData.get("imo_number").asText());
            }

            if (aisData.has("vessel_type")) {
                String vesselTypeStr = mapAISVesselType(aisData.get("vessel_type").asInt());
                vessel.setVesselType(Vessel.VesselType.fromString(vesselTypeStr));
            } else {
                vessel.setVesselType(Vessel.VesselType.OTHER);
            }

            if (aisData.has("dimensions")) {
                JsonNode dimensions = aisData.get("dimensions");
                if (dimensions.has("length")) {
                    vessel.setLength(BigDecimal.valueOf(dimensions.get("length").asDouble()));
                }
                if (dimensions.has("beam")) {
                    vessel.setBeam(BigDecimal.valueOf(dimensions.get("beam").asDouble()));
                }
            }

            vessel.setIsActive(true);
            vessel.setCreatedAt(LocalDateTime.now());
            vessel.setUpdatedAt(LocalDateTime.now());

            return vessel;

        } catch (Exception e) {
            logger.error("Error creating vessel from AIS data: {}", e.getMessage());
            return null;
        }
    }

    /**
     * Map AIS vessel type codes to our internal types
     */
    private String mapAISVesselType(int aisType) {
        if (aisType >= 70 && aisType <= 79) return "cargo";
        if (aisType >= 60 && aisType <= 69) return "passenger";
        if (aisType >= 80 && aisType <= 89) return "tanker";
        if (aisType == 30) return "fishing";
        if (aisType >= 35 && aisType <= 39) return "military";
        if (aisType >= 36 && aisType <= 37) return "pleasure";
        return "other";
    }

    /**
     * Test AIS API connectivity
     */
    public boolean testAISConnection() {
        if (!aisEnabled || aisApiKey.isEmpty()) {
            return false;
        }

        try {
            String url = aisApiUrl + "/health";
            
            HttpHeaders headers = new HttpHeaders();
            headers.set("Authorization", "Bearer " + aisApiKey);
            
            HttpEntity<String> entity = new HttpEntity<>(headers);
            
            ResponseEntity<String> response = restTemplate.exchange(
                url, HttpMethod.GET, entity, String.class
            );

            return response.getStatusCode().is2xxSuccessful();

        } catch (Exception e) {
            logger.error("AIS connection test failed: {}", e.getMessage());
            return false;
        }
    }

    /**
     * Get AIS service status
     */
    public String getAISStatus() {
        if (!aisEnabled) {
            return "DISABLED";
        }
        
        if (aisApiKey.isEmpty()) {
            return "NOT_CONFIGURED";
        }
        
        return testAISConnection() ? "CONNECTED" : "DISCONNECTED";
    }

    /**
     * Enable/disable AIS integration
     */
    public void setAISEnabled(boolean enabled) {
        this.aisEnabled = enabled;
        logger.info("AIS integration {}", enabled ? "enabled" : "disabled");
    }

    /**
     * Update AIS API configuration
     */
    public void updateAISConfig(String apiUrl, String apiKey) {
        this.aisApiUrl = apiUrl;
        this.aisApiKey = apiKey;
        logger.info("AIS configuration updated");
    }
}
