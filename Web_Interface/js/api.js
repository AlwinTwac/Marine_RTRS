/**
 * Maritime Emergency Response System - API Client
 * Handles all HTTP requests to the backend API
 */

class APIClient {
    constructor() {
        this.baseURL = CONFIG.API_BASE_URL;
        this.timeout = CONFIG.API_TIMEOUT || 30000;
        this.retryAttempts = CONFIG.API_RETRY_ATTEMPTS || 3;
        this.retryDelay = CONFIG.API_RETRY_DELAY || 1000;
    }

    /**
     * Get authentication token from localStorage
     */
    getAuthToken() {
        return localStorage.getItem('mers_token');
    }

    /**
     * Set authentication token
     */
    setAuthToken(token) {
        localStorage.setItem('mers_token', token);
    }

    /**
     * Remove authentication token
     */
    removeAuthToken() {
        localStorage.removeItem('mers_token');
    }

    /**
     * Get default headers for requests
     */
    getDefaultHeaders() {
        const headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        };

        const token = this.getAuthToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        return headers;
    }

    /**
     * Make HTTP request with retry logic
     */
    async makeRequest(url, options = {}, attempt = 1) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        try {
            const response = await fetch(this.baseURL + url, {
                ...options,
                headers: {
                    ...this.getDefaultHeaders(),
                    ...options.headers
                },
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            // Handle different response statuses
            if (response.status === 401) {
                this.removeAuthToken();
                throw new Error('Authentication required');
            }

            if (response.status === 403) {
                throw new Error('Access forbidden');
            }

            if (response.status === 429) {
                // Rate limited - wait and retry
                if (attempt <= this.retryAttempts) {
                    await this.delay(this.retryDelay * attempt);
                    return this.makeRequest(url, options, attempt + 1);
                }
                throw new Error('Rate limit exceeded');
            }

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            return data;

        } catch (error) {
            clearTimeout(timeoutId);

            // Retry on network errors
            if ((error.name === 'AbortError' || error.name === 'TypeError') && attempt <= this.retryAttempts) {
                await this.delay(this.retryDelay * attempt);
                return this.makeRequest(url, options, attempt + 1);
            }

            throw error;
        }
    }

    /**
     * Delay helper for retry logic
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * GET request
     */
    async get(url, params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const fullUrl = queryString ? `${url}?${queryString}` : url;
        
        return this.makeRequest(fullUrl, {
            method: 'GET'
        });
    }

    /**
     * POST request
     */
    async post(url, data = {}) {
        return this.makeRequest(url, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    /**
     * PUT request
     */
    async put(url, data = {}) {
        return this.makeRequest(url, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    /**
     * PATCH request
     */
    async patch(url, data = {}) {
        return this.makeRequest(url, {
            method: 'PATCH',
            body: JSON.stringify(data)
        });
    }

    /**
     * DELETE request
     */
    async delete(url) {
        return this.makeRequest(url, {
            method: 'DELETE'
        });
    }

    /**
     * Upload file
     */
    async upload(url, formData) {
        const headers = {};
        const token = this.getAuthToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        return this.makeRequest(url, {
            method: 'POST',
            headers,
            body: formData
        });
    }

    // Authentication methods
    async login(credentials) {
        const response = await this.post('/auth/login', credentials);
        if (response.success && response.data.token) {
            this.setAuthToken(response.data.token);
        }
        return response;
    }

    async logout() {
        try {
            await this.post('/auth/logout');
        } finally {
            this.removeAuthToken();
        }
    }

    async validateToken() {
        return this.get('/auth/validate');
    }

    // Vessel methods
    async getVessels(params = {}) {
        return this.get('/vessels', params);
    }

    async getVessel(id) {
        return this.get(`/vessels/${id}`);
    }

    async createVessel(data) {
        return this.post('/vessels', data);
    }

    async updateVessel(id, data) {
        return this.put(`/vessels/${id}`, data);
    }

    async deleteVessel(id) {
        return this.delete(`/vessels/${id}`);
    }

    async getVesselPositions(id, params = {}) {
        return this.get(`/vessels/${id}/positions`, params);
    }

    async updateVesselPosition(id, position) {
        return this.post(`/vessels/${id}/positions`, position);
    }

    async getVesselsInArea(lat, lon, radius) {
        return this.get(`/vessels/area/${lat}/${lon}/${radius}`);
    }

    // Incident methods
    async getIncidents(params = {}) {
        return this.get('/incidents', params);
    }

    async getIncident(id) {
        return this.get(`/incidents/${id}`);
    }

    async createIncident(data) {
        return this.post('/incidents', data);
    }

    async updateIncident(id, data) {
        return this.put(`/incidents/${id}`, data);
    }

    async updateIncidentStatus(id, status, notes = '') {
        return this.patch(`/incidents/${id}/status`, { status, notes });
    }

    async getRecentIncidents(limit = 10) {
        return this.get(`/incidents/recent/${limit}`);
    }

    // Alert methods
    async getAlerts(params = {}) {
        return this.get('/alerts', params);
    }

    async getAlert(id) {
        return this.get(`/alerts/${id}`);
    }

    async createAlert(data) {
        return this.post('/alerts', data);
    }

    async acknowledgeAlert(id) {
        return this.patch(`/alerts/${id}/acknowledge`);
    }

    async deactivateAlert(id) {
        return this.delete(`/alerts/${id}`);
    }

    // Communication methods
    async getCommunications(params = {}) {
        return this.get('/communications', params);
    }

    async sendMessage(data) {
        return this.post('/communications', data);
    }

    async markMessageAsRead(id) {
        return this.patch(`/communications/${id}/read`);
    }

    // Safety tips methods
    async getSafetyTips(params = {}) {
        return this.get('/safety-tips', params);
    }

    async getSafetyTipsByCategory(category) {
        return this.get(`/safety-tips/category/${category}`);
    }

    async createSafetyTip(data) {
        return this.post('/safety-tips', data);
    }

    // Dashboard methods
    async getDashboardStats() {
        return this.get('/dashboard/stats');
    }

    async getMapData() {
        return this.get('/dashboard/map-data');
    }

    // Geofence methods
    async getGeofences() {
        return this.get('/geofences');
    }

    async createGeofence(data) {
        return this.post('/geofences', data);
    }

    async updateGeofence(id, data) {
        return this.put(`/geofences/${id}`, data);
    }

    async deleteGeofence(id) {
        return this.delete(`/geofences/${id}`);
    }

    // User management methods
    async getUsers(params = {}) {
        return this.get('/users', params);
    }

    async getUser(id) {
        return this.get(`/users/${id}`);
    }

    async updateUser(id, data) {
        return this.put(`/users/${id}`, data);
    }

    // System configuration methods
    async getConfig() {
        return this.get('/config');
    }

    async updateConfig(key, value) {
        return this.put(`/config/${key}`, { value });
    }

    // Health check
    async healthCheck() {
        return this.get('/health');
    }
}

// Create global API instance
const API = new APIClient();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = APIClient;
}
