package com.mers.service;

import com.mers.model.Vessel;
import com.mers.model.VesselPosition;
import com.mers.model.GeofenceZone;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

/**
 * Service for creating and managing alerts in the maritime emergency response system
 */
@Service
public class AlertService {

    private static final Logger logger = LoggerFactory.getLogger(AlertService.class);

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @Autowired
    private NotificationService notificationService;

    /**
     * Create a geofence violation alert
     */
    public void createGeofenceViolationAlert(Vessel vessel, VesselPosition position, GeofenceZone zone) {
        try {
            String alertTitle = String.format("Geofence Violation: %s", zone.getZoneName());
            String alertMessage = String.format("Vessel %s (%s) has entered %s zone: %s", 
                vessel.getVesselName(), vessel.getCallSign(), zone.getZoneType().getValue(), zone.getZoneName());

            String priority = zone.isRestricted() ? "high" : "normal";

            // Create alert data
            AlertData alert = new AlertData();
            alert.setVesselId(vessel.getVesselId());
            alert.setTitle(alertTitle);
            alert.setMessage(alertMessage);
            alert.setPriority(priority);
            alert.setAlertType("geofence_violation");
            alert.setLatitude(position.getLatitude().doubleValue());
            alert.setLongitude(position.getLongitude().doubleValue());

            // Send alert
            sendAlert(alert);

            logger.warn("Geofence violation alert created for vessel {} in zone {}", 
                vessel.getVesselName(), zone.getZoneName());

        } catch (Exception e) {
            logger.error("Error creating geofence violation alert: {}", e.getMessage(), e);
        }
    }

    /**
     * Create a collision risk alert
     */
    public void createCollisionRiskAlert(Vessel vessel1, Vessel vessel2, double distance) {
        try {
            String alertTitle = "Collision Risk Alert";
            String alertMessage = String.format("Collision risk detected between vessels %s and %s. Distance: %.2f km", 
                vessel1.getVesselName(), vessel2.getVesselName(), distance);

            AlertData alert = new AlertData();
            alert.setVesselId(vessel1.getVesselId());
            alert.setTitle(alertTitle);
            alert.setMessage(alertMessage);
            alert.setPriority("urgent");
            alert.setAlertType("collision_risk");

            sendAlert(alert);

            logger.warn("Collision risk alert created for vessels {} and {} at distance {} km", 
                vessel1.getVesselName(), vessel2.getVesselName(), distance);

        } catch (Exception e) {
            logger.error("Error creating collision risk alert: {}", e.getMessage(), e);
        }
    }

    /**
     * Create a speed violation alert
     */
    public void createSpeedViolationAlert(Vessel vessel, VesselPosition position) {
        try {
            String alertTitle = "Speed Violation Alert";
            String alertMessage = String.format("Vessel %s is exceeding speed limit at %.1f knots", 
                vessel.getVesselName(), position.getSpeedKnots().doubleValue());

            AlertData alert = new AlertData();
            alert.setVesselId(vessel.getVesselId());
            alert.setTitle(alertTitle);
            alert.setMessage(alertMessage);
            alert.setPriority("high");
            alert.setAlertType("speed_violation");
            alert.setLatitude(position.getLatitude().doubleValue());
            alert.setLongitude(position.getLongitude().doubleValue());

            sendAlert(alert);

            logger.warn("Speed violation alert created for vessel {} at {} knots", 
                vessel.getVesselName(), position.getSpeedKnots());

        } catch (Exception e) {
            logger.error("Error creating speed violation alert: {}", e.getMessage(), e);
        }
    }

    /**
     * Create a course deviation alert
     */
    public void createCourseDeviationAlert(Vessel vessel, VesselPosition position, double courseDifference) {
        try {
            String alertTitle = "Course Deviation Alert";
            String alertMessage = String.format("Vessel %s has made a significant course change of %.1f degrees", 
                vessel.getVesselName(), courseDifference);

            AlertData alert = new AlertData();
            alert.setVesselId(vessel.getVesselId());
            alert.setTitle(alertTitle);
            alert.setMessage(alertMessage);
            alert.setPriority("normal");
            alert.setAlertType("course_deviation");
            alert.setLatitude(position.getLatitude().doubleValue());
            alert.setLongitude(position.getLongitude().doubleValue());

            sendAlert(alert);

            logger.info("Course deviation alert created for vessel {} with {} degree change", 
                vessel.getVesselName(), courseDifference);

        } catch (Exception e) {
            logger.error("Error creating course deviation alert: {}", e.getMessage(), e);
        }
    }

    /**
     * Create a geofence alert with specific parameters
     */
    public void createGeofenceAlert(Long vesselId, Long zoneId, String title, String message, 
                                  String priority, double latitude, double longitude) {
        try {
            AlertData alert = new AlertData();
            alert.setVesselId(vesselId);
            alert.setZoneId(zoneId);
            alert.setTitle(title);
            alert.setMessage(message);
            alert.setPriority(priority);
            alert.setAlertType("geofence");
            alert.setLatitude(latitude);
            alert.setLongitude(longitude);

            sendAlert(alert);

            logger.info("Geofence alert created: {}", title);

        } catch (Exception e) {
            logger.error("Error creating geofence alert: {}", e.getMessage(), e);
        }
    }

    /**
     * Send alert through multiple channels
     */
    private void sendAlert(AlertData alert) {
        try {
            // Send real-time notification via WebSocket
            messagingTemplate.convertAndSend("/topic/alerts", alert);

            // Send notifications via other channels
            if (notificationService != null) {
                notificationService.sendAlert(alert);
            }

            logger.debug("Alert sent successfully: {}", alert.getTitle());

        } catch (Exception e) {
            logger.error("Error sending alert: {}", e.getMessage(), e);
        }
    }

    /**
     * Alert data transfer object
     */
    public static class AlertData {
        private Long vesselId;
        private Long zoneId;
        private String title;
        private String message;
        private String priority;
        private String alertType;
        private double latitude;
        private double longitude;
        private String timestamp;

        public AlertData() {
            this.timestamp = java.time.LocalDateTime.now().toString();
        }

        // Getters and setters
        public Long getVesselId() { return vesselId; }
        public void setVesselId(Long vesselId) { this.vesselId = vesselId; }

        public Long getZoneId() { return zoneId; }
        public void setZoneId(Long zoneId) { this.zoneId = zoneId; }

        public String getTitle() { return title; }
        public void setTitle(String title) { this.title = title; }

        public String getMessage() { return message; }
        public void setMessage(String message) { this.message = message; }

        public String getPriority() { return priority; }
        public void setPriority(String priority) { this.priority = priority; }

        public String getAlertType() { return alertType; }
        public void setAlertType(String alertType) { this.alertType = alertType; }

        public double getLatitude() { return latitude; }
        public void setLatitude(double latitude) { this.latitude = latitude; }

        public double getLongitude() { return longitude; }
        public void setLongitude(double longitude) { this.longitude = longitude; }

        public String getTimestamp() { return timestamp; }
        public void setTimestamp(String timestamp) { this.timestamp = timestamp; }
    }
}
