/**
 * Debug utilities for MERS Web Interface
 * Helps identify and fix API connectivity issues
 */

class DebugUtils {
    constructor() {
        this.apiClient = new APIClient();
    }

    /**
     * Test API connectivity and endpoints
     */
    async testAPIConnectivity() {
        console.log('🔍 Testing API Connectivity...');
        
        const tests = [
            { name: 'Health Check', endpoint: '/health', method: 'GET', auth: false },
            { name: 'Dashboard Stats', endpoint: '/dashboard/stats', method: 'GET', auth: true },
            { name: 'Vessels List', endpoint: '/vessels', method: 'GET', auth: true },
            { name: 'Incidents List', endpoint: '/incidents', method: 'GET', auth: true },
            { name: 'Alerts List', endpoint: '/alerts', method: 'GET', auth: true },
            { name: 'Map Data', endpoint: '/dashboard/map-data', method: 'GET', auth: true }
        ];

        const results = [];

        for (const test of tests) {
            try {
                console.log(`Testing: ${test.name}...`);
                
                let response;
                if (test.auth) {
                    // Try to get a token first
                    const token = this.apiClient.getAuthToken();
                    if (!token) {
                        console.warn(`⚠️ ${test.name}: No auth token available`);
                        results.push({ ...test, status: 'SKIP', message: 'No auth token' });
                        continue;
                    }
                }

                response = await this.apiClient.request(test.method, test.endpoint);
                
                console.log(`✅ ${test.name}: SUCCESS`, response);
                results.push({ ...test, status: 'SUCCESS', data: response });
                
            } catch (error) {
                console.error(`❌ ${test.name}: FAILED`, error);
                results.push({ ...test, status: 'FAILED', error: error.message });
            }
        }

        return results;
    }

    /**
     * Test WebSocket connectivity
     */
    async testWebSocketConnectivity() {
        console.log('🔍 Testing WebSocket Connectivity...');
        
        return new Promise((resolve) => {
            const ws = new WebSocket(CONFIG.WEBSOCKET_URL);
            const timeout = setTimeout(() => {
                ws.close();
                resolve({ status: 'TIMEOUT', message: 'Connection timeout' });
            }, 5000);

            ws.onopen = () => {
                clearTimeout(timeout);
                console.log('✅ WebSocket: Connected successfully');
                ws.close();
                resolve({ status: 'SUCCESS', message: 'Connected successfully' });
            };

            ws.onerror = (error) => {
                clearTimeout(timeout);
                console.error('❌ WebSocket: Connection failed', error);
                resolve({ status: 'FAILED', message: 'Connection failed' });
            };

            ws.onclose = (event) => {
                if (event.code !== 1000) {
                    clearTimeout(timeout);
                    console.error('❌ WebSocket: Connection closed unexpectedly', event);
                    resolve({ status: 'FAILED', message: `Connection closed: ${event.code}` });
                }
            };
        });
    }

    /**
     * Create a test user session
     */
    async createTestSession() {
        console.log('🔍 Creating test session...');
        
        try {
            // Try to login with default admin credentials
            const response = await this.apiClient.request('POST', '/auth/login', {
                username: 'admin',
                password: 'password'
            });

            if (response.token) {
                this.apiClient.setAuthToken(response.token);
                console.log('✅ Test session created successfully');
                return { status: 'SUCCESS', token: response.token };
            } else {
                console.error('❌ Login failed: No token received');
                return { status: 'FAILED', message: 'No token received' };
            }
        } catch (error) {
            console.error('❌ Login failed:', error);
            return { status: 'FAILED', message: error.message };
        }
    }

    /**
     * Run comprehensive diagnostics
     */
    async runDiagnostics() {
        console.log('🚀 Running MERS Web Interface Diagnostics...');
        console.log('Configuration:', CONFIG);

        const results = {
            timestamp: new Date().toISOString(),
            config: CONFIG,
            tests: {}
        };

        // Test 1: API Health Check (no auth required)
        console.log('\n--- Test 1: API Health Check ---');
        try {
            const healthResponse = await this.apiClient.request('GET', '/health');
            results.tests.health = { status: 'SUCCESS', data: healthResponse };
            console.log('✅ API Health Check: PASSED');
        } catch (error) {
            results.tests.health = { status: 'FAILED', error: error.message };
            console.error('❌ API Health Check: FAILED', error.message);
        }

        // Test 2: Create test session
        console.log('\n--- Test 2: Authentication ---');
        const sessionResult = await this.createTestSession();
        results.tests.auth = sessionResult;

        // Test 3: API Endpoints (with auth)
        if (sessionResult.status === 'SUCCESS') {
            console.log('\n--- Test 3: API Endpoints ---');
            const apiResults = await this.testAPIConnectivity();
            results.tests.api = apiResults;
        }

        // Test 4: WebSocket connectivity
        console.log('\n--- Test 4: WebSocket ---');
        const wsResult = await this.testWebSocketConnectivity();
        results.tests.websocket = wsResult;

        // Display summary
        console.log('\n=== DIAGNOSTIC SUMMARY ===');
        console.table(results.tests);

        return results;
    }

    /**
     * Display helpful troubleshooting information
     */
    showTroubleshootingInfo() {
        console.log(`
🔧 TROUBLESHOOTING GUIDE

1. API Connection Issues:
   - Ensure PHP backend is running on: ${CONFIG.API_BASE_URL}
   - Check if database is accessible
   - Verify .env configuration in Web_Backend

2. WebSocket Connection Issues:
   - Ensure Java services are running on: ${CONFIG.WEBSOCKET_URL}
   - Check firewall settings
   - Verify WebSocket endpoint is accessible

3. Authentication Issues:
   - Check if users table has sample data
   - Verify password hashing matches backend
   - Check JWT secret configuration

4. Data Loading Issues:
   - Run sample_data.sql to populate database
   - Check database connection in backend
   - Verify API endpoints return data

5. Common Commands:
   - Load sample data: mysql -u mers_user -p mers_db < Database/sample_data.sql
   - Start PHP backend: cd Web_Backend/public && php -S localhost:8080
   - Start Java services: cd Java_Services && java -jar target/*.jar
        `);
    }
}

// Initialize debug utils when page loads
let debugUtils;
document.addEventListener('DOMContentLoaded', () => {
    debugUtils = new DebugUtils();
    
    // Add debug panel to page
    const debugPanel = document.createElement('div');
    debugPanel.id = 'debug-panel';
    debugPanel.style.cssText = `
        position: fixed;
        top: 10px;
        right: 10px;
        background: #f8f9fa;
        border: 1px solid #dee2e6;
        border-radius: 5px;
        padding: 10px;
        font-size: 12px;
        z-index: 9999;
        max-width: 300px;
        display: none;
    `;
    
    debugPanel.innerHTML = `
        <div style="font-weight: bold; margin-bottom: 10px;">🔧 Debug Panel</div>
        <button onclick="debugUtils.runDiagnostics()" class="btn btn-sm btn-primary mb-2">Run Diagnostics</button><br>
        <button onclick="debugUtils.showTroubleshootingInfo()" class="btn btn-sm btn-info mb-2">Show Help</button><br>
        <button onclick="debugUtils.createTestSession()" class="btn btn-sm btn-success mb-2">Test Login</button><br>
        <button onclick="document.getElementById('debug-panel').style.display='none'" class="btn btn-sm btn-secondary">Close</button>
    `;
    
    document.body.appendChild(debugPanel);
    
    // Add keyboard shortcut to show debug panel (Ctrl+Shift+D)
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.shiftKey && e.key === 'D') {
            const panel = document.getElementById('debug-panel');
            panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
        }
    });
    
    // Auto-run diagnostics if there are issues
    setTimeout(() => {
        if (document.querySelectorAll('[id$="Count"]').length > 0) {
            const hasData = Array.from(document.querySelectorAll('[id$="Count"]'))
                .some(el => el.textContent !== '--' && el.textContent !== '0');
            
            if (!hasData) {
                console.warn('⚠️ No data detected in dashboard. Press Ctrl+Shift+D for debug panel.');
                debugUtils.showTroubleshootingInfo();
            }
        }
    }, 3000);
});

// Export for global access
window.debugUtils = debugUtils;
