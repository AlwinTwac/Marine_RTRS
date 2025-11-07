# MERS Web Interface Troubleshooting Guide

## 🔍 **Common Issues and Solutions**

### **Issue 1: Dashboard Shows Loading Without Data**

**Symptoms:**
- Dashboard cards show "--" instead of numbers
- Map is empty
- Activity feed shows loading spinner

**Solutions:**

#### **Step 1: Check API Configuration**
```javascript
// Open browser console (F12) and check:
console.log(CONFIG.API_BASE_URL); // Should be http://localhost:8080/api/v1
console.log(CONFIG.WEBSOCKET_URL); // Should be ws://localhost:8081/ws
```

#### **Step 2: Verify Backend Services**
```bash
# Test PHP Backend
curl http://localhost:8080/api/v1/health

# Test Java Services  
curl http://localhost:8081/actuator/health
```

#### **Step 3: Load Sample Data**
```bash
# Navigate to project root
cd c:\atwc\Marine_RTTS

# Load sample data into database
mysql -u mers_user -ppassword mers_db < Database\sample_data.sql
```

#### **Step 4: Use Debug Panel**
1. Open web interface in browser
2. Press `Ctrl+Shift+D` to open debug panel
3. Click "Run Diagnostics" to identify issues
4. Check browser console for detailed error messages

---

### **Issue 2: Authentication Errors**

**Symptoms:**
- Login fails with "Invalid credentials"
- API returns 401 Unauthorized errors

**Solutions:**

#### **Check Default Credentials**
- Username: `admin`
- Password: `password`

#### **Verify User Data**
```sql
-- Check if admin user exists
SELECT * FROM users WHERE username = 'admin';

-- If no users exist, run sample_data.sql
```

#### **Reset Admin Password**
```sql
-- Update admin password (password = "password")
UPDATE users SET password_hash = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi' 
WHERE username = 'admin';
```

---

### **Issue 3: API Connection Errors**

**Symptoms:**
- Network errors in browser console
- "Failed to fetch" errors
- CORS errors

**Solutions:**

#### **Check Backend Services**
```bash
# Verify PHP backend is running
netstat -ano | findstr :8080

# Verify Java services are running  
netstat -ano | findstr :8081

# Start services if not running
cd Web_Backend\public
php -S localhost:8080

cd Java_Services
java -jar target\marine-emergency-services-1.0.0.jar
```

#### **Fix CORS Issues**
Ensure CORS middleware is properly configured in PHP backend:
```php
// In Web_Backend/src/Middleware/CorsMiddleware.php
$response = $response
    ->withHeader('Access-Control-Allow-Origin', '*')
    ->withHeader('Access-Control-Allow-Headers', 'X-Requested-With, Content-Type, Accept, Origin, Authorization')
    ->withHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
```

---

### **Issue 4: Database Connection Problems**

**Symptoms:**
- Database connection errors in PHP logs
- Empty responses from API endpoints

**Solutions:**

#### **Check Database Service**
```bash
# Check if MySQL is running
sc query mysql80

# Start MySQL if not running
net start mysql80
```

#### **Verify Database Configuration**
Check `Web_Backend\.env`:
```bash
DB_HOST=localhost
DB_PORT=3306
DB_NAME=mers_db
DB_USER=mers_user
DB_PASS=password
```

#### **Test Database Connection**
```bash
# Test connection manually
mysql -u mers_user -ppassword -h localhost mers_db

# Check if tables exist
SHOW TABLES;
```

---

### **Issue 5: WebSocket Connection Failures**

**Symptoms:**
- Real-time updates not working
- WebSocket connection errors in console

**Solutions:**

#### **Check Java Services**
```bash
# Verify Java services are running on correct port
curl http://localhost:8081/actuator/health

# Check WebSocket endpoint
# Should be accessible at ws://localhost:8081/ws
```

#### **Firewall Issues**
```bash
# Allow ports through Windows Firewall
netsh advfirewall firewall add rule name="MERS-PHP" dir=in action=allow protocol=TCP localport=8080
netsh advfirewall firewall add rule name="MERS-Java" dir=in action=allow protocol=TCP localport=8081
```

---

### **Issue 6: Map Not Loading**

**Symptoms:**
- Map container is empty or shows gray area
- Console errors about Leaflet

**Solutions:**

#### **Check Map Configuration**
```javascript
// Verify map configuration in config.js
console.log(CONFIG.MAP_DEFAULT_CENTER); // Should be [40.7128, -74.0060]
console.log(CONFIG.MAP_TILE_URL); // Should be valid tile server URL
```

#### **Network Connectivity**
- Ensure internet connection for map tiles
- Check if OpenStreetMap tiles are accessible

---

## 🚀 **Quick Start Checklist**

### **Prerequisites**
- [ ] MySQL service running
- [ ] PHP 8.2+ installed
- [ ] Java 17+ installed
- [ ] Composer installed

### **Setup Steps**
1. [ ] Load sample data: `mysql -u mers_user -ppassword mers_db < Database\sample_data.sql`
2. [ ] Install PHP dependencies: `cd Web_Backend && composer install`
3. [ ] Build Java services: `cd Java_Services && mvn clean package -DskipTests`
4. [ ] Start PHP backend: `cd Web_Backend\public && php -S localhost:8080`
5. [ ] Start Java services: `cd Java_Services && java -jar target\*.jar`
6. [ ] Start web interface: `cd Web_Interface && python -m http.server 8000`
7. [ ] Open browser: `http://localhost:8000`

### **Automated Setup**
Run the automated startup script:
```bash
# Double-click or run from command prompt
start-web-version.bat
```

---

## 🔧 **Debug Tools**

### **Browser Debug Panel**
- Press `Ctrl+Shift+D` in web interface
- Run diagnostics to identify issues
- Test individual API endpoints
- Check WebSocket connectivity

### **Browser Console Commands**
```javascript
// Test API connectivity
debugUtils.runDiagnostics()

// Create test session
debugUtils.createTestSession()

// Show troubleshooting info
debugUtils.showTroubleshootingInfo()

// Check current configuration
console.log(CONFIG)
```

### **Backend Logs**
- PHP errors: Check browser network tab
- Java logs: Check Java service console window
- Database logs: Check MySQL error log

---

## 📞 **Getting Help**

### **Log Files to Check**
1. Browser console (F12 → Console)
2. Browser network tab (F12 → Network)
3. PHP backend console output
4. Java services console output
5. MySQL error logs

### **Information to Gather**
- Browser version and type
- Operating system version
- Error messages from console
- Network request details
- Database connection status

### **Common Error Messages**

| Error | Cause | Solution |
|-------|-------|----------|
| `Failed to fetch` | Backend not running | Start PHP/Java services |
| `401 Unauthorized` | Authentication issue | Check login credentials |
| `CORS error` | Cross-origin request blocked | Configure CORS middleware |
| `Connection refused` | Service not accessible | Check service status and ports |
| `Database connection failed` | MySQL issue | Verify database service and config |

---

## ✅ **Verification Steps**

After fixing issues, verify everything works:

1. **API Health Check**: `http://localhost:8080/api/v1/health`
2. **Java Services Health**: `http://localhost:8081/actuator/health`
3. **Web Interface**: `http://localhost:8000`
4. **Login Test**: Use admin/password credentials
5. **Data Display**: Dashboard should show vessel/incident counts
6. **Map Display**: Map should show vessel positions
7. **Real-time Updates**: WebSocket connection should be active

Your MERS web interface should now be fully functional! 🚢
