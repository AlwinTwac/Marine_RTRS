package com.mers.service;

import com.twilio.Twilio;
import com.twilio.rest.api.v2010.account.Message;
import com.twilio.type.PhoneNumber;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Service for sending notifications via multiple channels (SMS, Email, Push)
 */
@Service
public class NotificationService {

    private static final Logger logger = LoggerFactory.getLogger(NotificationService.class);

    @Value("${mers.notifications.enabled:true}")
    private boolean notificationsEnabled;

    @Value("${mers.notifications.sms.enabled:false}")
    private boolean smsEnabled;

    @Value("${mers.notifications.email.enabled:true}")
    private boolean emailEnabled;

    @Value("${mers.notifications.push.enabled:true}")
    private boolean pushEnabled;

    @Value("${mers.notifications.twilio.account-sid:}")
    private String twilioAccountSid;

    @Value("${mers.notifications.twilio.auth-token:}")
    private String twilioAuthToken;

    @Value("${mers.notifications.twilio.from-number:}")
    private String twilioFromNumber;

    @Value("${mers.notifications.twilio.alert-to:}")
    private String alertPhoneNumber;

    private boolean twilioInitialized = false;

    /**
     * Initialize Twilio client on service startup
     */
    @PostConstruct
    public void initializeTwilio() {
        try {
            if (twilioAccountSid != null && !twilioAccountSid.isEmpty() &&
                twilioAuthToken != null && !twilioAuthToken.isEmpty()) {
                Twilio.init(twilioAccountSid, twilioAuthToken);
                twilioInitialized = true;
                logger.info("Twilio SMS service initialized successfully");
            } else {
                logger.warn("Twilio credentials not configured. SMS notifications will be disabled.");
            }
        } catch (Exception e) {
            logger.error("Failed to initialize Twilio: {}", e.getMessage(), e);
            twilioInitialized = false;
        }
    }

    /**
     * Send alert notification through available channels
     */
    public void sendAlert(AlertService.AlertData alert) {
        if (!notificationsEnabled) {
            logger.debug("Notifications are disabled");
            return;
        }

        try {
            // Send SMS notification for urgent alerts
            if (smsEnabled && "urgent".equals(alert.getPriority())) {
                sendSmsNotification(alert);
            }

            // Send email notification
            if (emailEnabled) {
                sendEmailNotification(alert);
            }

            // Send push notification
            if (pushEnabled) {
                sendPushNotification(alert);
            }

            logger.info("Notifications sent for alert: {}", alert.getTitle());

        } catch (Exception e) {
            logger.error("Error sending notifications for alert: {}", e.getMessage(), e);
        }
    }

    /**
     * Send SMS notification using Twilio
     */
    private void sendSmsNotification(AlertService.AlertData alert) {
        if (!twilioInitialized) {
            logger.warn("Twilio not initialized. Skipping SMS notification.");
            return;
        }

        if (alertPhoneNumber == null || alertPhoneNumber.isEmpty()) {
            logger.warn("Alert phone number not configured. Skipping SMS notification.");
            return;
        }

        try {
            // Build SMS message
            String smsBody = buildSmsMessage(alert);

            // Send SMS via Twilio
            Message message = Message.creator(
                new PhoneNumber(alertPhoneNumber),
                new PhoneNumber(twilioFromNumber),
                smsBody
            ).create();

            logger.info("SMS notification sent successfully. SID: {}, Status: {}", 
                message.getSid(), message.getStatus());

        } catch (Exception e) {
            logger.error("Error sending SMS notification: {}", e.getMessage(), e);
        }
    }

    /**
     * Build formatted SMS message for alerts
     */
    private String buildSmsMessage(AlertService.AlertData alert) {
        StringBuilder message = new StringBuilder();
        message.append("🚨 MERS ALERT\n\n");
        message.append("Type: ").append(alert.getAlertType().toUpperCase()).append("\n");
        message.append("Priority: ").append(alert.getPriority().toUpperCase()).append("\n\n");
        message.append(alert.getTitle()).append("\n\n");
        message.append(alert.getMessage()).append("\n\n");
        
        if (alert.getLatitude() != 0.0 && alert.getLongitude() != 0.0) {
            message.append("Location: ").append(String.format("%.6f, %.6f", 
                alert.getLatitude(), alert.getLongitude())).append("\n");
        }
        
        message.append("Time: ").append(alert.getTimestamp());
        
        return message.toString();
    }

    /**
     * Send email notification (placeholder implementation)
     */
    private void sendEmailNotification(AlertService.AlertData alert) {
        try {
            // TODO: Implement email notification
            logger.info("Email notification would be sent: {}", alert.getTitle());
        } catch (Exception e) {
            logger.error("Error sending email notification: {}", e.getMessage(), e);
        }
    }

    /**
     * Send push notification (placeholder implementation)
     */
    private void sendPushNotification(AlertService.AlertData alert) {
        try {
            // TODO: Implement push notification via Pusher or similar service
            logger.info("Push notification would be sent: {}", alert.getTitle());
        } catch (Exception e) {
            logger.error("Error sending push notification: {}", e.getMessage(), e);
        }
    }
}
