# Testing SMS Alerts - Quick Guide

## Prerequisites
1. Ensure environment variables are set in `application.yml`
2. Java service must be running
3. Twilio account must be active with credits

## Method 1: Run Java Services and Monitor Logs

### Start the Service
```bash
cd Java_Services
mvn clean install
mvn spring-boot:run
```

### Watch for Initialization
Look for this log message:
```
Twilio SMS service initialized successfully
```

If you see `Twilio credentials not configured`, check your environment variables.

## Method 2: Test via REST API (If Available)

Create a test alert by posting to the alerts endpoint:
```bash
curl -X POST http://localhost:8080/api/alerts/test-collision \
  -H "Content-Type: application/json" \
  -d '{
    "vessel1Name": "Test Vessel 1",
    "vessel2Name": "Test Vessel 2",
    "distance": 1.5,
    "latitude": -17.8292,
    "longitude": 31.0522
  }'
```

## Method 3: Simulate Vessel Positions

### Insert Test Vessel Data
```sql
-- Insert two test vessels
INSERT INTO vessels (vessel_name, call_sign, mmsi, vessel_type, is_active) 
VALUES ('Test Ship Alpha', 'TSTA', '123456789', 'cargo', 1);

INSERT INTO vessels (vessel_name, call_sign, mmsi, vessel_type, is_active) 
VALUES ('Test Ship Beta', 'TSTB', '987654321', 'tanker', 1);

-- Insert positions that will trigger collision alert
-- (vessels within 2km, opposite courses)
INSERT INTO vessel_positions (vessel_id, latitude, longitude, speed_knots, course_degrees, timestamp)
SELECT vessel_id, -17.8292, 31.0522, 15.0, 90.0, NOW()
FROM vessels WHERE call_sign = 'TSTA';

INSERT INTO vessel_positions (vessel_id, latitude, longitude, speed_knots, course_degrees, timestamp)
SELECT vessel_id, -17.8292, 31.0700, 12.0, 270.0, NOW()
FROM vessels WHERE call_sign = 'TSTB';
```

## Expected SMS Format

When a collision alert is triggered, you'll receive:

```
🚨 MERS ALERT

Type: COLLISION_RISK
Priority: URGENT

Collision Risk Alert

Collision risk detected between vessels Test Ship Alpha and Test Ship Beta. Distance: 1.50 km

Location: -17.829200, 31.052200
Time: 2025-10-29T10:18:00.123456
```

## Verification Checklist

- [ ] Java service starts without errors
- [ ] Log shows "Twilio SMS service initialized successfully"
- [ ] Collision detection runs (check VesselTrackingService logs)
- [ ] Alert created with priority "urgent"
- [ ] SMS sent (check for "SMS notification sent successfully" log)
- [ ] SMS received on phone +263782931580

## Common Issues

### Issue: "Twilio not initialized"
**Solution**: Check environment variables are correctly set:
```bash
# On Windows (PowerShell)
$env:TWILIO_SID
$env:TWILIO_TOKEN
$env:TWILIO_FROM
$env:TWILIO_ALERT_TO
```

### Issue: "Unable to create record"
**Solution**: Verify Twilio phone number format and account status at https://console.twilio.com

### Issue: SMS not received
**Solution**: 
1. Check Twilio console logs
2. Verify recipient number format (+263782931580)
3. Ensure phone can receive international SMS
4. Check Twilio account credits

## Log Monitoring

Monitor these specific log entries:
```bash
# Filter Java service logs for SMS-related entries
tail -f logs/mers-java-services.log | grep -i "sms\|twilio\|collision"
```

Expected log sequence for successful SMS:
1. `Twilio SMS service initialized successfully`
2. `Collision risk detected between X and Y at distance: X.XX km`
3. `Collision risk alert created for vessels X and Y`
4. `SMS notification sent successfully. SID: SMXXXXXXXXX, Status: queued`

## Quick Debug Commands

### Check Database for Recent Alerts
```sql
SELECT alert_id, alert_type, priority, title, message, created_at 
FROM alerts 
WHERE alert_type = 'collision_risk' 
ORDER BY created_at DESC 
LIMIT 5;
```

### Check Recent Vessel Positions
```sql
SELECT v.vessel_name, vp.latitude, vp.longitude, vp.speed_knots, vp.course_degrees, vp.timestamp
FROM vessel_positions vp
JOIN vessels v ON v.vessel_id = vp.vessel_id
ORDER BY vp.timestamp DESC
LIMIT 10;
```

### Verify Twilio Configuration in Java
Check the application is reading environment variables:
```bash
# In application logs at startup, look for:
# "Twilio SMS service initialized successfully"
```

## Contact Information

- **SMS Recipient**: [Set in TWILIO_ALERT_TO environment variable]
- **Twilio From Number**: [Set in TWILIO_FROM environment variable]
- **Twilio Account SID**: [Set in TWILIO_SID environment variable]
