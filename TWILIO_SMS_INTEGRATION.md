# Twilio SMS Integration for Collision Alerts

## Overview
The system now sends SMS alerts via Twilio when vessels are within collision range (2km) and on a collision course.

## Configuration

### Environment Variables
The following credentials have been configured in:
- `.env.local`
- `Web_Backend/.env`
- `Java_Services/src/main/resources/application.yml`

```
TWILIO_SID=your_twilio_account_sid
TWILIO_TOKEN=your_twilio_auth_token
TWILIO_FROM=your_twilio_phone_number
TWILIO_ALERT_TO=recipient_phone_number
```

## How It Works

### 1. Collision Detection
Located in: `Java_Services/src/main/java/com/mers/service/VesselTrackingService.java`

- Monitors vessels in real-time
- Checks for collision risks when vessels are within 2km
- Determines if vessels are on collision course (opposite directions within 30°)

### 2. Alert Creation
Located in: `Java_Services/src/main/java/com/mers/service/AlertService.java`

- Creates collision alerts with priority "urgent"
- Includes vessel names, distance, and location data
- Sends alerts through NotificationService

### 3. SMS Notification
Located in: `Java_Services/src/main/java/com/mers/service/NotificationService.java`

- Initializes Twilio on service startup
- Sends SMS only for "urgent" priority alerts (collision risks)
- Formats message with alert details and coordinates

## SMS Message Format

```
🚨 MERS ALERT

Type: COLLISION_RISK
Priority: URGENT

Collision Risk Alert

Collision risk detected between vessels [Vessel1] and [Vessel2]. Distance: X.XX km

Location: -17.XXXXX, 31.XXXXX
Time: 2025-10-29T10:18:00
```

## Testing

### Option 1: Manual Testing with Real Vessels
1. Start the Java services: `cd Java_Services && mvn spring-boot:run`
2. Simulate two vessels moving toward each other within 2km
3. System will automatically detect collision risk and send SMS

### Option 2: Direct Alert Test
Create a test alert via API or database to trigger notifications.

## Trigger Conditions

SMS alerts are sent when **ALL** of these conditions are met:
- ✅ SMS notifications enabled (`mers.notifications.sms.enabled=true`)
- ✅ Alert priority is "urgent"
- ✅ Two vessels within 2km distance
- ✅ Vessels on collision course (courses nearly opposite)
- ✅ Both vessels moving (speed > 1 knot)
- ✅ Twilio credentials configured
- ✅ Alert phone number configured

## Files Modified

1. **Environment Configuration**
   - `.env.local` - Added Twilio credentials and recipient phone
   - `Web_Backend/.env` - Added Twilio credentials and recipient phone
   - `Java_Services/src/main/resources/application.yml` - Enabled SMS and added config

2. **Code Implementation**
   - `Java_Services/src/main/java/com/mers/service/NotificationService.java` - Full Twilio integration

## Dependencies

Twilio SDK already included in `pom.xml`:
```xml
<dependency>
    <groupId>com.twilio.sdk</groupId>
    <artifactId>twilio</artifactId>
    <version>9.14.1</version>
</dependency>
```

## Troubleshooting

### SMS Not Sending?
1. Check Java service logs for Twilio initialization message
2. Verify environment variables are loaded: `echo $TWILIO_SID`
3. Ensure phone numbers include country code (+263 for Zimbabwe)
4. Verify Twilio account has sufficient credits
5. Check for any Twilio API errors in logs

### Testing Logs
Monitor these log messages:
- `Twilio SMS service initialized successfully` - Startup success
- `SMS notification sent successfully. SID: XXX` - Message sent
- `Collision risk detected between X and Y` - Collision detected

## Security Notes

⚠️ **IMPORTANT**: The Twilio credentials are currently in plain text in `.env` files. For production:
1. Use environment variables or secret management systems
2. Never commit `.env` files to version control
3. Rotate credentials regularly
4. Consider using Twilio API key/secret instead of auth token

## Next Steps

To extend functionality:
1. Add SMS for other alert types (geofence violations, speed violations)
2. Support multiple recipient phone numbers
3. Add SMS opt-in/opt-out functionality
4. Implement SMS delivery status tracking
5. Add rate limiting to prevent SMS spam
