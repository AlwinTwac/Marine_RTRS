/**
 * Maritime Emergency Response System - Main Application
 * Handles navigation, initialization, and global functionality
 */

class MERSApp {
    constructor() {
        this.currentSection = 'dashboard';
        this.isInitialized = false;
        this.websocket = null;
        this.map = null;
        this.refreshInterval = null;
        
        this.init();
    }

    async init() {
        try {
            console.log('Initializing MERS Application...');
            
            // Initialize global API client
            window.API = {
                get: async (endpoint) => {
                    return await this.makeRequest('GET', endpoint);
                },
                post: async (endpoint, data) => {
                    return await this.makeRequest('POST', endpoint, data);
                },
                put: async (endpoint, data) => {
                    return await this.makeRequest('PUT', endpoint, data);
                },
                delete: async (endpoint) => {
                    return await this.makeRequest('DELETE', endpoint);
                }
            };
            
            // Initialize components
            await this.initializeAuth();
            this.initializeNavigation();
            this.initializeWebSocket();
            this.initializeMap();
            this.initializeEventListeners();
            
            // Load initial data
            await this.loadDashboardData();
            
            // Start auto-refresh
            this.startAutoRefresh();
            
            this.isInitialized = true;
            console.log('MERS Application initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize application:', error);
            this.showError('Failed to initialize application. Please refresh the page.');
        }
    }

    async initializeAuth() {
        // Check if user is authenticated
        const token = localStorage.getItem('mers_token');
        if (!token) {
            // Redirect to login page or show login modal
            console.log('No authentication token found');
            return;
        }

        try {
            // Validate token with server
            const response = await API.get('/auth/validate');
            if (response.success) {
                document.getElementById('currentUser').textContent = response.data.user.full_name;
            } else {
                localStorage.removeItem('mers_token');
                // Redirect to login
            }
        } catch (error) {
            console.error('Token validation failed:', error);
            localStorage.removeItem('mers_token');
        }
    }

    initializeNavigation() {
        // Handle navigation clicks
        document.querySelectorAll('[data-section]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = e.target.getAttribute('data-section');
                this.navigateToSection(section);
            });
        });

        // Handle browser back/forward
        window.addEventListener('popstate', (e) => {
            const section = e.state?.section || 'dashboard';
            this.navigateToSection(section, false);
        });
    }

    navigateToSection(section, pushState = true) {
        if (section === this.currentSection) return;

        // Hide current section
        document.querySelectorAll('.content-section').forEach(el => {
            el.classList.remove('active');
        });

        // Show new section
        const sectionElement = document.getElementById(`${section}-section`);
        if (sectionElement) {
            sectionElement.classList.add('active');
        }

        // Update navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        
        const activeLink = document.querySelector(`[data-section="${section}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }

        // Update URL
        if (pushState) {
            history.pushState({ section }, '', `#${section}`);
        }

        this.currentSection = section;

        // Load section-specific data
        this.loadSectionData(section);
    }

    async loadSectionData(section) {
        try {
            switch (section) {
                case 'dashboard':
                    await this.loadDashboardData();
                    break;
                case 'vessels':
                    await this.loadVesselsData();
                    break;
                case 'incidents':
                    await this.loadIncidentsData();
                    break;
                case 'alerts':
                    await this.loadAlertsData();
                    break;
                case 'communications':
                    await this.loadCommunicationsData();
                    break;
                case 'insights':
                    await this.loadInsightsData();
                    break;
            }
        } catch (error) {
            console.error(`Failed to load ${section} data:`, error);
            this.showError(`Failed to load ${section} data`);
        }
    }

    async loadDashboardData() {
        try {
            // Load dashboard statistics
            const statsResponse = await API.get('/dashboard/stats');
            if (statsResponse.success) {
                this.updateDashboardStats(statsResponse.data);
            }

            // Load map data
            const mapResponse = await API.get('/dashboard/map-data');
            if (mapResponse.success) {
                this.updateMapData(mapResponse.data);
            }

            // Load recent activities
            const activitiesResponse = await API.get('/incidents/recent/10');
            if (activitiesResponse.success) {
                this.updateActivityFeed(activitiesResponse.data);
            }

        } catch (error) {
            console.error('Failed to load dashboard data:', error);
        }
    }

    updateDashboardStats(stats) {
        // Update status cards
        document.getElementById('activeVesselsCount').textContent = stats.active_vessels || '--';
        document.getElementById('activeIncidentsCount').textContent = stats.active_incidents || '--';
        document.getElementById('activeAlertsCount').textContent = stats.active_alerts || '--';
        
        // Update system status
        const systemStatusEl = document.getElementById('systemStatus');
        systemStatusEl.textContent = stats.system_status || 'OPERATIONAL';
        systemStatusEl.className = `mb-0 ${stats.system_status === 'OPERATIONAL' ? 'text-success' : 'text-danger'}`;

        // Update statistics
        document.getElementById('avgResponseTime').textContent = stats.avg_response_time || '--';
        document.getElementById('incidentsToday').textContent = stats.incidents_today || '--';
        document.getElementById('alertsSent').textContent = stats.alerts_sent || '--';

        // Update change indicators
        document.getElementById('vesselsChange').textContent = stats.vessels_change || '--';
        document.getElementById('incidentsStatus').textContent = stats.incidents_status || 'Monitoring all incidents';
        document.getElementById('alertsStatus').textContent = stats.alerts_status || 'Real-time monitoring';
        document.getElementById('systemUptime').textContent = stats.system_uptime || 'All systems operational';
    }

    updateMapData(data) {
        if (this.map && data.vessels) {
            // Clear existing markers
            this.map.clearMarkers();
            
            // Add vessel markers
            data.vessels.forEach(vessel => {
                if (vessel.latitude !== null && vessel.longitude !== null) {
                    this.map.addVesselMarker(vessel);
                }
            });

            // Store vessel data for auto-fit functionality
            this.lastVesselData = data.vessels;

            // Auto-fit map to show all vessels
            this.map.checkAndAutoFit(data.vessels);

            // Add incident markers
            if (data.incidents) {
                data.incidents.forEach(incident => {
                    if (incident.latitude && incident.longitude) {
                        this.map.addIncidentMarker(incident);
                    }
                });
            }

            // Add alert markers
            if (data.alerts) {
                data.alerts.forEach(alert => {
                    if (alert.latitude && alert.longitude) {
                        this.map.addAlertMarker(alert);
                    }
                });
            }
        }
    }

    updateActivityFeed(activities) {
        const feedElement = document.getElementById('activityFeed');
        if (!feedElement) return;

        feedElement.innerHTML = '';

        activities.forEach(activity => {
            const activityElement = this.createActivityItem(activity);
            feedElement.appendChild(activityElement);
        });
    }

    createActivityItem(activity) {
        const item = document.createElement('div');
        item.className = 'activity-item d-flex align-items-start';

        const iconClass = this.getActivityIconClass(activity.incident_type, activity.severity);
        const timeAgo = this.getTimeAgo(new Date(activity.reported_at));

        item.innerHTML = `
            <div class="activity-icon ${iconClass}">
                <i class="fas ${this.getActivityIcon(activity.incident_type)}"></i>
            </div>
            <div class="flex-grow-1">
                <div class="d-flex justify-content-between align-items-start">
                    <h6 class="mb-1">${activity.incident_number}</h6>
                    <span class="activity-time">${timeAgo}</span>
                </div>
                <p class="mb-1">${activity.description}</p>
                <small class="text-muted">
                    <span class="badge severity-${activity.severity}">${activity.severity.toUpperCase()}</span>
                    <span class="badge status-${activity.status} ms-1">${activity.status.toUpperCase()}</span>
                </small>
            </div>
        `;

        item.addEventListener('click', () => {
            this.showIncidentDetails(activity.incident_id);
        });

        return item;
    }

    getActivityIconClass(type, severity) {
        if (severity === 'critical') return 'emergency';
        if (severity === 'high') return 'warning';
        if (severity === 'medium') return 'info';
        return 'success';
    }

    getActivityIcon(type) {
        const icons = {
            collision: 'fa-car-crash',
            grounding: 'fa-anchor',
            fire: 'fa-fire',
            flooding: 'fa-water',
            man_overboard: 'fa-life-ring',
            medical_emergency: 'fa-heartbeat',
            mechanical_failure: 'fa-wrench',
            piracy: 'fa-skull-crossbones',
            weather: 'fa-cloud-rain',
            other: 'fa-exclamation-triangle'
        };
        return icons[type] || 'fa-exclamation-triangle';
    }

    getTimeAgo(date) {
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHours / 24);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        return `${diffDays}d ago`;
    }

    initializeWebSocket() {
        try {
            this.websocket = new WebSocketManager();
            this.websocket.connect();

            // Subscribe to events
            this.websocket.on('vessel-position', (data) => {
                this.handleVesselPositionUpdate(data);
            });

            this.websocket.on('new-incident', (data) => {
                this.handleNewIncident(data);
            });

            this.websocket.on('new-alert', (data) => {
                this.handleNewAlert(data);
            });

            this.websocket.on('connection-status', (status) => {
                this.updateConnectionStatus(status);
            });

        } catch (error) {
            console.error('Failed to initialize WebSocket:', error);
        }
    }

    initializeMap() {
        try {
            this.map = new MapManager('mapContainer');
            this.map.initialize();

            // Initialize notification system
            if (window.notificationManager) {
                window.notificationManager.init();
            }

        } catch (error) {
            console.error('Failed to initialize map:', error);
        }
    }

    initializeEventListeners() {
        // Map view buttons
        document.querySelectorAll('[data-map-view]').forEach(button => {
            button.addEventListener('click', (e) => {
                const view = e.target.getAttribute('data-map-view');
                this.switchMapView(view);
                
                // Update button states
                document.querySelectorAll('[data-map-view]').forEach(btn => {
                    btn.classList.remove('active');
                });
                e.target.classList.add('active');
            });
        });

        // Center GPS vessels button
        const centerGPSBtn = document.getElementById('centerGPSVesselsBtn');
        if (centerGPSBtn) {
            centerGPSBtn.addEventListener('click', () => {
                if (this.map) {
                    this.map.centerOnGPSVessels();
                }
            });
        }

        // Flexible zoom button (disable auto-zoom)
        const flexibleZoomBtn = document.getElementById('flexibleZoomBtn');
        if (flexibleZoomBtn) {
            flexibleZoomBtn.addEventListener('click', () => {
                if (this.map) {
                    this.map.enableFlexibleZoom();
                    // Update button states
                    flexibleZoomBtn.classList.add('active');
                    document.getElementById('resetAutoZoomBtn')?.classList.remove('active');
                }
            });
        }

        // Reset auto-zoom button (re-enable auto-zoom)
        const resetAutoZoomBtn = document.getElementById('resetAutoZoomBtn');
        if (resetAutoZoomBtn) {
            resetAutoZoomBtn.addEventListener('click', () => {
                if (this.map) {
                    this.map.resetAutoZoom();
                    // Update button states
                    resetAutoZoomBtn.classList.add('active');
                    document.getElementById('flexibleZoomBtn')?.classList.remove('active');
                }
            });
        }

        // Quick action buttons
        document.addEventListener('click', (e) => {
            if (e.target.matches('[onclick]')) {
                e.preventDefault();
                const action = e.target.getAttribute('onclick');
                if (action) {
                    // Execute the action safely
                    this.executeQuickAction(action);
                }
            }
        });
    }

    switchMapView(view) {
        if (this.map) {
            this.map.setView(view);
        }
    }

    executeQuickAction(action) {
        switch (action) {
            case 'createEmergencyIncident()':
                this.createEmergencyIncident();
                break;
            case 'broadcastAlert()':
                this.broadcastAlert();
                break;
            case 'showVesselSearch()':
                this.showVesselSearch();
                break;
            case 'showCommunications()':
                this.showCommunications();
                break;
        }
    }

    handleVesselPositionUpdate(data) {
        if (this.map) {
            this.map.updateVesselPosition(data);
        }
        
        // Update vessel count if needed
        if (this.currentSection === 'dashboard') {
            // Optionally refresh vessel count
        }
    }

    handleNewIncident(data) {
        // Show notification
        this.showNotification('New Emergency Incident', data.description, 'danger');
        
        // Update incident count
        const currentCount = parseInt(document.getElementById('activeIncidentsCount').textContent) || 0;
        document.getElementById('activeIncidentsCount').textContent = currentCount + 1;
        
        // Add to activity feed
        this.prependActivityItem(data);
        
        // Update map if showing incidents
        if (this.map && data.latitude && data.longitude) {
            this.map.addIncidentMarker(data);
        }
    }

    handleNewAlert(data) {
        // Show notification
        this.showNotification('New Alert', data.message, 'warning');
        
        // Update alert count
        const currentCount = parseInt(document.getElementById('activeAlertsCount').textContent) || 0;
        document.getElementById('activeAlertsCount').textContent = currentCount + 1;
        
        // Update map if showing alerts
        if (this.map && data.latitude && data.longitude) {
            this.map.addAlertMarker(data);
        }
    }

    updateConnectionStatus(status) {
        const statusElement = document.getElementById('connectionStatus');
        const icon = statusElement.querySelector('i');
        const text = statusElement.querySelector('span');

        statusElement.className = 'connection-status';
        
        switch (status) {
            case 'connected':
                statusElement.classList.add('connected');
                icon.className = 'fas fa-wifi text-success me-2';
                text.textContent = 'Connected';
                break;
            case 'disconnected':
                statusElement.classList.add('disconnected');
                icon.className = 'fas fa-wifi-slash text-danger me-2';
                text.textContent = 'Disconnected';
                break;
            case 'connecting':
                statusElement.classList.add('connecting');
                icon.className = 'fas fa-spinner fa-spin text-warning me-2';
                text.textContent = 'Connecting...';
                break;
        }
    }

    startAutoRefresh() {
        // Refresh dashboard data every 30 seconds
        this.refreshInterval = setInterval(() => {
            if (this.currentSection === 'dashboard') {
                this.loadDashboardData();
            }
        }, 30000);
    }

    stopAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
    }

    showNotification(title, message, type = 'info') {
        // Create toast notification
        const toast = document.createElement('div');
        toast.className = `toast align-items-center text-white bg-${type} border-0`;
        toast.setAttribute('role', 'alert');
        toast.innerHTML = `
            <div class="d-flex">
                <div class="toast-body">
                    <strong>${title}</strong><br>
                    ${message}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        `;

        // Add to toast container
        let container = document.querySelector('.toast-container');
        if (!container) {
            container = document.createElement('div');
            container.className = 'toast-container';
            document.body.appendChild(container);
        }

        container.appendChild(toast);

        // Show toast
        const bsToast = new bootstrap.Toast(toast, { delay: 5000 });
        bsToast.show();

        // Remove from DOM after hiding
        toast.addEventListener('hidden.bs.toast', () => {
            toast.remove();
        });
    }

    showError(message) {
        this.showNotification('Error', message, 'danger');
    }

    showSuccess(message) {
        this.showNotification('Success', message, 'success');
    }

    // Quick Action Methods
    createEmergencyIncident() {
        // Navigate to incidents section and show create form
        this.navigateToSection('incidents');
        // TODO: Show create incident modal
    }

    broadcastAlert() {
        // Navigate to alerts section and show broadcast form
        this.navigateToSection('alerts');
        // TODO: Show broadcast alert modal
    }

    showVesselSearch() {
        // Navigate to vessels section and focus search
        this.navigateToSection('vessels');
        // TODO: Focus vessel search input
    }

    showCommunications() {
        // Navigate to communications section
        this.navigateToSection('communications');
    }

    showIncidentDetails(incidentId) {
        // TODO: Show incident details modal
        console.log('Show incident details:', incidentId);
    }

    showVesselSearch() {
        // Navigate to vessels section and focus search
        this.navigateToSection('vessels');
        // TODO: Focus vessel search input
    }

    showCommunications() {
        // Navigate to communications section
        this.navigateToSection('communications');
    }

    async loadVesselsData() {
        const container = document.getElementById('vesselsContent');
        
        try {
            const response = await this.makeRequest('GET', '/vessels');

            if (!response.success) {
                throw new Error(response.message || 'Failed to load vessels');
            }

            const vessels = Array.isArray(response.data) ? response.data : [];

            if (!vessels || vessels.length === 0) {
                container.innerHTML = `
                    <div class="text-center py-5 text-muted">
                        <i class="fas fa-ship fa-2x mb-3"></i>
                        <p class="mb-0">No vessels available in the system.</p>
                    </div>
                `;
                return;
            }

            const rows = vessels.map(vessel => {
                return `
                    <tr>
                        <td class="fw-semibold">${vessel.vessel_name || 'N/A'}</td>
                        <td>${vessel.vessel_type || 'N/A'}</td>
                        <td>${vessel.mmsi || 'N/A'}</td>
                        <td>${vessel.call_sign || 'N/A'}</td>
                        <td>${vessel.latitude && vessel.longitude ? `${parseFloat(vessel.latitude).toFixed(4)}, ${parseFloat(vessel.longitude).toFixed(4)}` : 'N/A'}</td>
                        <td>${vessel.speed_knots !== null && vessel.speed_knots !== undefined ? `${parseFloat(vessel.speed_knots).toFixed(1)} kts` : 'N/A'}</td>
                        <td>${vessel.last_position_update ? new Date(vessel.last_position_update).toLocaleString() : vessel.updated_at ? new Date(vessel.updated_at).toLocaleString() : 'N/A'}</td>
                    </tr>
                `;
            }).join('');

            container.innerHTML = `
                <div class="card">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-center mb-3">
                            <h5 class="card-title mb-0"><i class="fas fa-ship me-2"></i>Active Vessels</h5>
                            <span class="badge bg-primary">
                                ${vessels.length} vessel${vessels.length === 1 ? '' : 's'}
                            </span>
                        </div>
                        <div class="table-responsive">
                            <table class="table table-striped align-middle">
                                <thead class="table-light">
                                    <tr>
                                        <th>Name</th>
                                        <th>Type</th>
                                        <th>MMSI</th>
                                        <th>Call Sign</th>
                                        <th>Position</th>
                                        <th>Speed</th>
                                        <th>Last Update</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${rows}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            `;
        } catch (error) {
            console.error('Failed to load vessels data:', error);
            container.innerHTML = `
                <div class="alert alert-danger d-flex align-items-center" role="alert">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    <div>
                        Unable to load vessels. ${error.message || ''}
                    </div>
                </div>
            `;
        }
    }

    async loadIncidentsData() {
        const container = document.getElementById('incidentsContent');
        if (!container) {
            return;
        }

        container.innerHTML = `
            <div class="text-center py-5">
                <div class="spinner-border text-primary" role="status">
                    <span class="visually-hidden">Loading incidents...</span>
                </div>
            </div>
        `;

        try {
            const response = await this.makeRequest('GET', '/incidents');

            if (!response.success) {
                throw new Error(response.message || 'Failed to load incidents');
            }

            const incidents = Array.isArray(response.data) ? response.data : [];

            // Create comprehensive incidents management interface
            container.innerHTML = `
                <div class="row mb-4">
                    <div class="col-lg-8">
                        <div class="d-flex justify-content-between align-items-center">
                            <div class="input-group" style="max-width: 400px;">
                                <input type="text" class="form-control" id="incidentSearchInput" placeholder="Search incidents...">
                                <button class="btn btn-outline-secondary" type="button" onclick="searchIncidents()">
                                    <i class="fas fa-search"></i>
                                </button>
                            </div>
                            <div class="btn-group">
                                <button class="btn btn-outline-primary active" onclick="filterIncidents('all')">All</button>
                                <button class="btn btn-outline-warning" onclick="filterIncidents('active')">Active</button>
                                <button class="btn btn-outline-success" onclick="filterIncidents('resolved')">Resolved</button>
                            </div>
                        </div>
                    </div>
                    <div class="col-lg-4 text-end">
                        <button class="btn btn-danger" onclick="showCreateIncidentModal()">
                            <i class="fas fa-plus me-2"></i>Report New Incident
                        </button>
                    </div>
                </div>

                <!-- Statistics Cards -->
                <div class="row mb-4">
                    <div class="col-md-3">
                        <div class="card bg-danger text-white">
                            <div class="card-body">
                                <div class="d-flex justify-content-between">
                                    <div>
                                        <h4 class="mb-0" id="criticalIncidents">${incidents.filter(i => i.severity === 'critical').length}</h4>
                                        <small>Critical</small>
                                    </div>
                                    <i class="fas fa-exclamation-triangle fa-2x opacity-75"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-3">
                        <div class="card bg-warning text-white">
                            <div class="card-body">
                                <div class="d-flex justify-content-between">
                                    <div>
                                        <h4 class="mb-0" id="highIncidents">${incidents.filter(i => i.severity === 'high').length}</h4>
                                        <small>High Priority</small>
                                    </div>
                                    <i class="fas fa-exclamation fa-2x opacity-75"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-3">
                        <div class="card bg-info text-white">
                            <div class="card-body">
                                <div class="d-flex justify-content-between">
                                    <div>
                                        <h4 class="mb-0" id="activeIncidents">${incidents.filter(i => i.status === 'active' || i.status === 'investigating').length}</h4>
                                        <small>Active</small>
                                    </div>
                                    <i class="fas fa-clock fa-2x opacity-75"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-3">
                        <div class="card bg-success text-white">
                            <div class="card-body">
                                <div class="d-flex justify-content-between">
                                    <div>
                                        <h4 class="mb-0" id="resolvedIncidents">${incidents.filter(i => i.status === 'resolved').length}</h4>
                                        <small>Resolved</small>
                                    </div>
                                    <i class="fas fa-check fa-2x opacity-75"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Incidents List -->
                <div class="card">
                    <div class="card-header">
                        <h5 class="card-title mb-0">
                            <i class="fas fa-list me-2"></i>Incident Reports
                        </h5>
                    </div>
                    <div class="card-body p-0">
                        <div class="table-responsive">
                            <table class="table table-hover mb-0" id="incidentsTable">
                                <thead class="table-light">
                                    <tr>
                                        <th>ID</th>
                                        <th>Type</th>
                                        <th>Severity</th>
                                        <th>Status</th>
                                        <th>Vessel</th>
                                        <th>Location</th>
                                        <th>Reported</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody id="incidentsTableBody">
                                    ${this.generateIncidentsTableRows(incidents)}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            `;

            // Add sample incidents if none exist
            if (incidents.length === 0) {
                this.addSampleIncidents();
            }

        } catch (error) {
            console.error('Failed to load incidents data:', error);
            container.innerHTML = `
                <div class="alert alert-danger d-flex align-items-center" role="alert">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    <div>
                        Unable to load incidents. ${error.message || ''}
                    </div>
                </div>
            `;
        }
    }

    async loadAlertsData() {
        const container = document.getElementById('alertsContent');
        if (!container) {
            return;
        }

        // Initialize alerts manager if not already done
        if (!window.alertsManager) {
            window.alertsManager = new AlertsManager();
        }
        
        // Load alerts using the alerts manager
        await window.alertsManager.loadAlerts();
    }

    async loadCommunicationsData() {
        const container = document.getElementById('communicationsContent');
        if (!container) {
            return;
        }

        container.innerHTML = `
            <div class="text-center py-5">
                <div class="spinner-border text-primary" role="status">
                    <span class="visually-hidden">Loading communications...</span>
                </div>
            </div>
        `;

        try {
            const response = await this.makeRequest('GET', '/communications');

            if (!response.success) {
                throw new Error(response.message || 'Failed to load communications');
            }

            const communications = Array.isArray(response.data) ? response.data : [];

            // Create comprehensive communications hub interface
            container.innerHTML = `
                <div class="row">
                    <!-- Left Panel - Message List -->
                    <div class="col-lg-4">
                        <div class="card h-100">
                            <div class="card-header d-flex justify-content-between align-items-center">
                                <h5 class="mb-0">
                                    <i class="fas fa-inbox me-2"></i>Messages
                                </h5>
                                <button class="btn btn-primary btn-sm" onclick="showNewMessageModal()">
                                    <i class="fas fa-plus me-1"></i>New
                                </button>
                            </div>
                            <div class="card-body p-0">
                                <!-- Message Filters -->
                                <div class="p-3 border-bottom">
                                    <div class="btn-group w-100" role="group">
                                        <button class="btn btn-outline-primary active btn-sm" onclick="filterMessages('all')">All</button>
                                        <button class="btn btn-outline-danger btn-sm" onclick="filterMessages('emergency')">Emergency</button>
                                        <button class="btn btn-outline-warning btn-sm" onclick="filterMessages('urgent')">Urgent</button>
                                        <button class="btn btn-outline-info btn-sm" onclick="filterMessages('routine')">Routine</button>
                                    </div>
                                </div>
                                
                                <!-- Message List -->
                                <div class="message-list" id="messageList" style="max-height: 500px; overflow-y: auto;">
                                    ${this.generateMessageList(communications)}
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Right Panel - Message Details & Compose -->
                    <div class="col-lg-8">
                        <div class="row mb-4">
                            <!-- Statistics Cards -->
                            <div class="col-md-3">
                                <div class="card bg-danger text-white">
                                    <div class="card-body text-center">
                                        <h4 class="mb-0">${communications.filter(c => c.priority === 'urgent').length}</h4>
                                        <small>Emergency</small>
                                    </div>
                                </div>
                            </div>
                            <div class="col-md-3">
                                <div class="card bg-warning text-white">
                                    <div class="card-body text-center">
                                        <h4 class="mb-0">${communications.filter(c => c.priority === 'high').length}</h4>
                                        <small>High Priority</small>
                                    </div>
                                </div>
                            </div>
                            <div class="col-md-3">
                                <div class="card bg-info text-white">
                                    <div class="card-body text-center">
                                        <h4 class="mb-0">${communications.filter(c => c.status === 'sent').length}</h4>
                                        <small>Sent Today</small>
                                    </div>
                                </div>
                            </div>
                            <div class="col-md-3">
                                <div class="card bg-success text-white">
                                    <div class="card-body text-center">
                                        <h4 class="mb-0">${communications.filter(c => c.status === 'delivered').length}</h4>
                                        <small>Delivered</small>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Message Details Panel -->
                        <div class="card">
                            <div class="card-header">
                                <h5 class="mb-0">
                                    <i class="fas fa-envelope-open me-2"></i>Message Details
                                </h5>
                            </div>
                            <div class="card-body" id="messageDetails">
                                <div class="text-center text-muted py-5">
                                    <i class="fas fa-envelope fa-3x mb-3"></i>
                                    <p>Select a message to view details</p>
                                </div>
                            </div>
                        </div>

                        <!-- Quick Actions -->
                        <div class="card mt-3">
                            <div class="card-header">
                                <h5 class="mb-0">
                                    <i class="fas fa-bolt me-2"></i>Quick Actions
                                </h5>
                            </div>
                            <div class="card-body">
                                <div class="row g-2">
                                    <div class="col-md-4">
                                        <button class="btn btn-danger w-100" onclick="sendEmergencyBroadcast()">
                                            <i class="fas fa-exclamation-triangle me-2"></i>
                                            Emergency Broadcast
                                        </button>
                                    </div>
                                    <div class="col-md-4">
                                        <button class="btn btn-warning w-100" onclick="sendWeatherAlert()">
                                            <i class="fas fa-cloud-rain me-2"></i>
                                            Weather Alert
                                        </button>
                                    </div>
                                    <div class="col-md-4">
                                        <button class="btn btn-info w-100" onclick="sendNavigationNotice()">
                                            <i class="fas fa-compass me-2"></i>
                                            Navigation Notice
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;

        } catch (error) {
            console.error('Failed to load communications data:', error);
            container.innerHTML = `
                <div class="alert alert-danger d-flex align-items-center" role="alert">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    <div>
                        Unable to load communications. ${error.message || ''}
                    </div>
                </div>
            `;
        }
    }

    generateIncidentsTableRows(incidents) {
        if (!incidents || incidents.length === 0) {
            return `
                <tr>
                    <td colspan="8" class="text-center py-4 text-muted">
                        <i class="fas fa-info-circle me-2"></i>
                        No incidents reported. Click "Report New Incident" to add one.
                    </td>
                </tr>
            `;
        }

        return incidents.map(incident => {
            const severityColors = {
                'critical': 'danger',
                'high': 'warning', 
                'medium': 'info',
                'low': 'secondary'
            };

            const statusColors = {
                'active': 'danger',
                'investigating': 'warning',
                'resolved': 'success',
                'closed': 'secondary'
            };

            const incidentTypes = {
                'collision': 'car-crash',
                'grounding': 'anchor',
                'fire': 'fire',
                'flooding': 'water',
                'man_overboard': 'life-ring',
                'medical_emergency': 'heartbeat',
                'mechanical_failure': 'wrench',
                'piracy': 'skull-crossbones',
                'weather': 'cloud-rain',
                'other': 'exclamation-triangle'
            };

            return `
                <tr onclick="viewIncidentDetails(${incident.incident_id})" style="cursor: pointer;">
                    <td><strong>#${incident.incident_id || 'N/A'}</strong></td>
                    <td>
                        <i class="fas fa-${incidentTypes[incident.incident_type] || 'exclamation-triangle'} me-2"></i>
                        ${incident.incident_type?.replace('_', ' ').toUpperCase() || 'Unknown'}
                    </td>
                    <td>
                        <span class="badge bg-${severityColors[incident.severity] || 'secondary'}">
                            ${incident.severity?.toUpperCase() || 'UNKNOWN'}
                        </span>
                    </td>
                    <td>
                        <span class="badge bg-${statusColors[incident.status] || 'secondary'}">
                            ${incident.status?.toUpperCase() || 'UNKNOWN'}
                        </span>
                    </td>
                    <td>${incident.vessel_name || 'N/A'}</td>
                    <td>
                        ${incident.latitude && incident.longitude ? 
                            `${incident.latitude.toFixed(4)}, ${incident.longitude.toFixed(4)}` : 
                            'N/A'
                        }
                    </td>
                    <td>${incident.reported_at ? new Date(incident.reported_at).toLocaleString() : 'N/A'}</td>
                    <td>
                        <div class="btn-group btn-group-sm">
                            <button class="btn btn-outline-primary" onclick="event.stopPropagation(); viewIncidentDetails(${incident.incident_id})" title="View Details">
                                <i class="fas fa-eye"></i>
                            </button>
                            <button class="btn btn-outline-warning" onclick="event.stopPropagation(); editIncident(${incident.incident_id})" title="Edit">
                                <i class="fas fa-edit"></i>
                            </button>
                            ${incident.status !== 'resolved' ? 
                                `<button class="btn btn-outline-success" onclick="event.stopPropagation(); resolveIncident(${incident.incident_id})" title="Resolve">
                                    <i class="fas fa-check"></i>
                                </button>` : ''
                            }
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    generateMessageList(communications) {
        if (!communications || communications.length === 0) {
            return `
                <div class="p-3 text-center text-muted">
                    <i class="fas fa-inbox fa-2x mb-2"></i>
                    <p class="mb-0">No messages found</p>
                </div>
            `;
        }

        return communications.map(comm => {
            const priorityColors = {
                'urgent': 'danger',
                'high': 'warning',
                'medium': 'info', 
                'normal': 'secondary',
                'low': 'light'
            };

            const typeIcons = {
                'emergency': 'exclamation-triangle',
                'distress': 'life-ring',
                'radio': 'radio',
                'broadcast': 'bullhorn',
                'routine': 'envelope'
            };

            return `
                <div class="message-item p-3 border-bottom" onclick="selectMessage(${comm.id})" style="cursor: pointer;">
                    <div class="d-flex justify-content-between align-items-start">
                        <div class="flex-grow-1">
                            <div class="d-flex align-items-center mb-1">
                                <i class="fas fa-${typeIcons[comm.type] || 'envelope'} me-2 text-${priorityColors[comm.priority] || 'secondary'}"></i>
                                <strong class="text-truncate">${comm.from}</strong>
                                <i class="fas fa-arrow-right mx-2 text-muted"></i>
                                <span class="text-muted text-truncate">${comm.to}</span>
                            </div>
                            <p class="mb-1 text-truncate">${comm.message}</p>
                            <small class="text-muted">
                                <i class="fas fa-clock me-1"></i>
                                ${new Date(comm.timestamp).toLocaleString()}
                            </small>
                        </div>
                        <span class="badge bg-${priorityColors[comm.priority] || 'secondary'} ms-2">
                            ${comm.priority?.toUpperCase() || 'NORMAL'}
                        </span>
                    </div>
                </div>
            `;
        }).join('');
    }

    addSampleIncidents() {
        // Add some sample incidents for demonstration
        const sampleIncidents = [
            {
                incident_id: 1,
                incident_type: 'collision',
                severity: 'high',
                status: 'investigating',
                vessel_name: 'ESP32-1',
                latitude: 40.7128,
                longitude: -74.0060,
                reported_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
                description: 'Potential collision risk detected between vessels'
            },
            {
                incident_id: 2,
                incident_type: 'mechanical_failure',
                severity: 'medium',
                status: 'active',
                vessel_name: 'ESP32-2',
                latitude: 40.7200,
                longitude: -74.0100,
                reported_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
                description: 'Engine performance issues reported'
            }
        ];

        const tableBody = document.getElementById('incidentsTableBody');
        if (tableBody) {
            tableBody.innerHTML = this.generateIncidentsTableRows(sampleIncidents);
        }
    }

    generateAlertsTableRows(alerts) {
        if (!alerts || alerts.length === 0) {
            return `
                <tr>
                    <td colspan="8" class="text-center py-4 text-muted">
                        <i class="fas fa-info-circle me-2"></i>
                        No alerts found. System is operating normally.
                    </td>
                </tr>
            `;
        }

        return alerts.map(alert => {
            const priorityColors = {
                'urgent': 'danger',
                'high': 'warning',
                'medium': 'info',
                'low': 'secondary'
            };

            const statusColors = {
                'active': 'danger',
                'acknowledged': 'warning',
                'resolved': 'success',
                'dismissed': 'secondary'
            };

            const alertTypes = {
                'proximity': 'users',
                'collision': 'car-crash',
                'grounding': 'anchor',
                'weather': 'cloud-rain',
                'system': 'cog',
                'security': 'shield-alt',
                'navigation': 'compass',
                'emergency': 'exclamation-triangle'
            };

            const vesselInfo = alert.vessel1_name && alert.vessel2_name ? 
                `${alert.vessel1_name} & ${alert.vessel2_name}` :
                alert.vessel1_name || alert.vessel2_name || 'System';

            return `
                <tr onclick="viewAlertDetails(${alert.alert_id})" style="cursor: pointer;">
                    <td><strong>#${alert.alert_id || 'N/A'}</strong></td>
                    <td>
                        <i class="fas fa-${alertTypes[alert.type] || 'bell'} me-2"></i>
                        ${alert.type?.replace('_', ' ').toUpperCase() || 'SYSTEM'}
                    </td>
                    <td>
                        <span class="badge bg-${priorityColors[alert.priority] || 'secondary'}">
                            ${alert.priority?.toUpperCase() || 'MEDIUM'}
                        </span>
                    </td>
                    <td>
                        <span class="badge bg-${statusColors[alert.status] || 'secondary'}">
                            ${alert.status?.toUpperCase() || 'ACTIVE'}
                        </span>
                    </td>
                    <td>${vesselInfo}</td>
                    <td class="text-truncate" style="max-width: 300px;">${alert.message || 'No message'}</td>
                    <td>${alert.created_at ? new Date(alert.created_at).toLocaleString() : 'N/A'}</td>
                    <td>
                        <div class="btn-group btn-group-sm">
                            <button class="btn btn-outline-primary" onclick="event.stopPropagation(); viewAlertDetails(${alert.alert_id})" title="View Details">
                                <i class="fas fa-eye"></i>
                            </button>
                            ${alert.status === 'active' ? 
                                `<button class="btn btn-outline-warning" onclick="event.stopPropagation(); acknowledgeAlert(${alert.alert_id})" title="Acknowledge">
                                    <i class="fas fa-check"></i>
                                </button>` : ''
                            }
                            ${alert.status !== 'resolved' ? 
                                `<button class="btn btn-outline-success" onclick="event.stopPropagation(); resolveAlert(${alert.alert_id})" title="Resolve">
                                    <i class="fas fa-check-double"></i>
                                </button>` : ''
                            }
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    addSampleAlerts() {
        // Add some sample alerts for demonstration
        const sampleAlerts = [
            {
                alert_id: 1,
                type: 'proximity',
                priority: 'high',
                status: 'active',
                message: 'Two vessels detected within 50 meters - collision risk',
                vessel1_name: 'ESP32-1',
                vessel2_name: 'ESP32-2',
                distance: 45.2,
                created_at: new Date(Date.now() - 30 * 60 * 1000).toISOString()
            },
            {
                alert_id: 2,
                type: 'weather',
                priority: 'medium',
                status: 'acknowledged',
                message: 'Severe weather warning issued for navigation area',
                vessel1_name: 'All Vessels',
                created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
            },
            {
                alert_id: 3,
                type: 'system',
                priority: 'low',
                status: 'resolved',
                message: 'GPS signal quality degraded - now restored',
                vessel1_name: 'ESP32-1',
                created_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString()
            }
        ];

        const tableBody = document.getElementById('alertsTableBody');
        if (tableBody) {
            tableBody.innerHTML = this.generateAlertsTableRows(sampleAlerts);
        }
    }

    /**
     * Make API request
     */
    async makeRequest(method, endpoint, data = null) {
        const url = `${CONFIG.API_BASE_URL}${endpoint}`;
        const headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        };

        const token = localStorage.getItem('mers_token');
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const config = { method, headers };
        if (data) {
            config.body = JSON.stringify(data);
        }

        const response = await fetch(url, config);
        const result = await response.json();
        
        if (response.ok) {
            return { success: true, ...result };
        } else {
            return { success: false, ...result };
        }
    }

    prependActivityItem(activity) {
        const feedElement = document.getElementById('activityFeed');
        if (feedElement) {
            const activityElement = this.createActivityItem(activity);
            feedElement.insertBefore(activityElement, feedElement.firstChild);
            
            // Remove last item if more than 10
            const items = feedElement.querySelectorAll('.activity-item');
            if (items.length > 10) {
                items[items.length - 1].remove();
            }
        }
    }

    async loadInsightsData() {
        try {
            // Initialize insights manager
            if (window.insightsManager) {
                await window.insightsManager.loadInsights();
            } else {
                console.warn('Insights manager not initialized');
            }
        } catch (error) {
            console.error('Error loading insights:', error);
            const container = document.getElementById('insightsContent');
            if (container) {
                container.innerHTML = `
                    <div class="alert alert-danger">
                        <i class="fas fa-exclamation-triangle me-2"></i>
                        Error loading insights: ${error.message}
                    </div>
                `;
            }
        }
    }
}

// Global functions for backward compatibility
function logout() {
    localStorage.removeItem('mers_token');
    window.location.href = '/login.html';
}

// Global functions for incidents management
function filterIncidents(status) {
    const buttons = document.querySelectorAll('[onclick*="filterIncidents"]');
    buttons.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    const rows = document.querySelectorAll('#incidentsTable tbody tr');
    rows.forEach(row => {
        if (status === 'all') {
            row.style.display = '';
        } else {
            const statusCell = row.cells[3]?.textContent.toLowerCase();
            row.style.display = statusCell?.includes(status) ? '' : 'none';
        }
    });
}

function searchIncidents() {
    const searchTerm = document.getElementById('incidentSearchInput').value.toLowerCase();
    const rows = document.querySelectorAll('#incidentsTable tbody tr');
    
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
    });
}

function viewIncidentDetails(incidentId) {
    alert(`Viewing details for incident #${incidentId}`);
    // TODO: Implement incident details modal
}

function editIncident(incidentId) {
    alert(`Editing incident #${incidentId}`);
    // TODO: Implement incident edit modal
}

function resolveIncident(incidentId) {
    if (confirm(`Mark incident #${incidentId} as resolved?`)) {
        alert(`Incident #${incidentId} marked as resolved`);
        // TODO: Implement incident resolution
    }
}

function showCreateIncidentModal() {
    alert('Create New Incident Modal - TODO: Implement');
    // TODO: Implement create incident modal
}

// Global functions for alerts management
function filterAlerts(priority) {
    const buttons = document.querySelectorAll('[onclick*="filterAlerts"]');
    buttons.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    const rows = document.querySelectorAll('#alertsTable tbody tr');
    rows.forEach(row => {
        if (priority === 'all') {
            row.style.display = '';
        } else if (priority === 'active') {
            const statusCell = row.cells[3]?.textContent.toLowerCase();
            row.style.display = statusCell?.includes('active') ? '' : 'none';
        } else {
            const priorityCell = row.cells[2]?.textContent.toLowerCase();
            row.style.display = priorityCell?.includes(priority) ? '' : 'none';
        }
    });
}

function searchAlerts() {
    const searchTerm = document.getElementById('alertSearchInput').value.toLowerCase();
    const rows = document.querySelectorAll('#alertsTable tbody tr');
    
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
    });
}

function viewAlertDetails(alertId) {
    alert(`Viewing details for alert #${alertId}`);
    // TODO: Implement alert details modal
}

function acknowledgeAlert(alertId) {
    if (confirm(`Acknowledge alert #${alertId}?`)) {
        alert(`Alert #${alertId} acknowledged`);
        // TODO: Implement alert acknowledgment
    }
}

function resolveAlert(alertId) {
    if (confirm(`Mark alert #${alertId} as resolved?`)) {
        alert(`Alert #${alertId} marked as resolved`);
        // TODO: Implement alert resolution
    }
}

function showCreateAlertModal() {
    alert('Create New Alert Modal - TODO: Implement');
    // TODO: Implement create alert modal
}

// Global functions for communications management
function filterMessages(type) {
    const buttons = document.querySelectorAll('[onclick*="filterMessages"]');
    buttons.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    const messages = document.querySelectorAll('.message-item');
    messages.forEach(msg => {
        if (type === 'all') {
            msg.style.display = '';
        } else {
            const msgType = msg.querySelector('i').className;
            const priority = msg.querySelector('.badge').textContent.toLowerCase();
            
            let show = false;
            if (type === 'emergency' && (priority.includes('urgent') || msgType.includes('exclamation'))) show = true;
            if (type === 'urgent' && priority.includes('high')) show = true;
            if (type === 'routine' && (priority.includes('normal') || priority.includes('low'))) show = true;
            
            msg.style.display = show ? '' : 'none';
        }
    });
}

function selectMessage(messageId) {
    // Remove previous selection
    document.querySelectorAll('.message-item').forEach(item => {
        item.classList.remove('bg-light');
    });
    
    // Highlight selected message
    event.currentTarget.classList.add('bg-light');
    
    // Show message details
    const messageDetails = document.getElementById('messageDetails');
    messageDetails.innerHTML = `
        <div class="d-flex justify-content-between align-items-start mb-3">
            <h6>Message #${messageId}</h6>
            <div class="btn-group btn-group-sm">
                <button class="btn btn-outline-primary" onclick="replyToMessage(${messageId})">
                    <i class="fas fa-reply me-1"></i>Reply
                </button>
                <button class="btn btn-outline-success" onclick="forwardMessage(${messageId})">
                    <i class="fas fa-share me-1"></i>Forward
                </button>
                <button class="btn btn-outline-danger" onclick="deleteMessage(${messageId})">
                    <i class="fas fa-trash me-1"></i>Delete
                </button>
            </div>
        </div>
        <div class="alert alert-info">
            <strong>From:</strong> Coast Guard Station Alpha<br>
            <strong>To:</strong> All Vessels<br>
            <strong>Time:</strong> ${new Date().toLocaleString()}<br>
            <strong>Priority:</strong> <span class="badge bg-warning">HIGH</span>
        </div>
        <div class="border-start border-3 border-primary ps-3">
            <p>Weather advisory: Strong winds expected in sector 7-G. All vessels exercise caution and reduce speed accordingly.</p>
        </div>
    `;
}

function showNewMessageModal() {
    alert('New Message Modal - TODO: Implement');
    // TODO: Implement new message modal
}

function sendEmergencyBroadcast() {
    if (confirm('Send emergency broadcast to all vessels?')) {
        alert('Emergency broadcast sent to all vessels');
        // TODO: Implement emergency broadcast
    }
}

function sendWeatherAlert() {
    alert('Weather Alert Modal - TODO: Implement');
    // TODO: Implement weather alert modal
}

function sendNavigationNotice() {
    alert('Navigation Notice Modal - TODO: Implement');
    // TODO: Implement navigation notice modal
}

function replyToMessage(messageId) {
    alert(`Reply to message #${messageId} - TODO: Implement`);
}

function forwardMessage(messageId) {
    alert(`Forward message #${messageId} - TODO: Implement`);
}

function deleteMessage(messageId) {
    if (confirm(`Delete message #${messageId}?`)) {
        alert(`Message #${messageId} deleted`);
    }
}

// Initialize application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.mersApp = new MERSApp();
});

// Handle page unload
window.addEventListener('beforeunload', () => {
    if (window.mersApp) {
        window.mersApp.stopAutoRefresh();
        if (window.mersApp.websocket) {
            window.mersApp.websocket.disconnect();
        }
    }
    if (window.incidentsManager) {
        window.incidentsManager.destroy();
    }
});
