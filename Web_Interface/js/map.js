/**
 * Maritime Emergency Response System - Map Manager
 * Handles all map-related functionality using Leaflet
 */

class MapManager {
    constructor(containerId) {
        this.containerId = containerId;
        this.map = null;
        this.markers = {
            vessels: new Map(),
            incidents: new Map(),
            alerts: new Map(),
            geofences: new Map()
        };
        this.layers = {
            vessels: null,
            incidents: null,
            alerts: null,
            geofences: null
        };
        this.currentView = 'vessels';
        this.isInitialized = false;
        this.userHasInteracted = false; // Track if user has manually interacted with map
        this.lastAutoZoomTime = 0; // Track when last auto-zoom occurred
        this.autoZoomCooldown = 10000; // 10 seconds cooldown between auto-zooms
    }

    /**
     * Initialize the map
     */
    initialize() {
        try {
            // Create map instance
            this.map = L.map(this.containerId, {
                center: CONFIG.MAP_DEFAULT_CENTER,
                zoom: CONFIG.MAP_DEFAULT_ZOOM,
                minZoom: CONFIG.MAP_MIN_ZOOM,
                maxZoom: CONFIG.MAP_MAX_ZOOM,
                zoomControl: true,
                attributionControl: true
            });

            // Add tile layer
            L.tileLayer(CONFIG.MAP_TILE_URL, {
                attribution: CONFIG.MAP_ATTRIBUTION,
                maxZoom: CONFIG.MAP_MAX_ZOOM
            }).addTo(this.map);

            // Initialize layer groups
            this.initializeLayers();

            // Add map controls
            this.addMapControls();

            // Load initial data
            this.loadMapData();

            // Set up auto-refresh for real-time GPS updates
            this.setupAutoRefresh();

            // Add event listeners to track user interaction
            this.map.on('zoomstart', () => {
                this.userHasInteracted = true;
                console.log('User zoom detected - disabling auto-zoom');
            });

            this.map.on('dragstart', () => {
                this.userHasInteracted = true;
                console.log('User drag detected - disabling auto-zoom');
            });

            this.map.on('click', () => {
                this.userHasInteracted = true;
            });

            // Reset user interaction flag after some time of inactivity
            this.map.on('zoomend dragend', () => {
                setTimeout(() => {
                    // Allow auto-zoom again after 30 seconds of no interaction
                    if (Date.now() - this.lastAutoZoomTime > 30000) {
                        this.userHasInteracted = false;
                        console.log('Auto-zoom re-enabled after inactivity period');
                    }
                }, 30000);
            });

            this.isInitialized = true;
            console.log('Map initialized successfully');
            
            // Update status indicator
            const statusElement = document.getElementById('mapStatus');
            if (statusElement) {
                statusElement.innerHTML = '<i class="fas fa-check-circle text-success"></i> Map Ready';
            }

        } catch (error) {
            console.error('Failed to initialize map:', error);
        }
    }

    /**
     * Setup auto-refresh for real-time GPS updates
     */
    setupAutoRefresh() {
        // Refresh map data every 5 seconds for real-time GPS tracking
        this.refreshInterval = setInterval(() => {
            if (this.isInitialized && document.getElementById(this.containerId)) {
                this.loadMapData();
            }
        }, 5000); // 5 seconds for more frequent updates
        
        console.log('Auto-refresh setup: updating every 5 seconds');
    }

    /**
     * Initialize layer groups for different data types
     */
    initializeLayers() {
        this.layers.vessels = L.layerGroup().addTo(this.map);
        this.layers.incidents = L.layerGroup();
        this.layers.alerts = L.layerGroup();
        this.layers.geofences = L.layerGroup();
    }

    /**
     * Add custom map controls
     */
    addMapControls() {
        // Add legend control
        const legend = L.control({ position: 'bottomleft' });
        legend.onAdd = () => {
            const div = L.DomUtil.create('div', 'map-legend');
            div.innerHTML = this.createLegendHTML();
            return div;
        };
        legend.addTo(this.map);

        // Add layer control
        const overlays = {
            'Vessels': this.layers.vessels,
            'Incidents': this.layers.incidents,
            'Alerts': this.layers.alerts,
            'Geofences': this.layers.geofences
        };

        L.control.layers(null, overlays, { position: 'topright' }).addTo(this.map);

        // Add fit to vessels control
        const fitControl = L.control({ position: 'topleft' });
        fitControl.onAdd = () => {
            const div = L.DomUtil.create('div', 'leaflet-control-fit');
            div.innerHTML = `
                <button class="btn btn-sm btn-outline-primary" id="fitToVesselsBtn" 
                        title="Fit map to show all vessels" style="margin: 10px;">
                    <i class="fas fa-expand-arrows-alt"></i> Fit Vessels
                </button>
            `;
            return div;
        };
        fitControl.addTo(this.map);
    }

    /**
     * Create legend HTML
     */
    createLegendHTML() {
        let html = '<h6><i class="fas fa-map-marker-alt me-2"></i>Map Legend</h6>';
        
        // Vessel types
        html += '<div class="legend-section"><strong>Vessels:</strong>';
        Object.entries(CONFIG.VESSEL_TYPES).forEach(([key, type]) => {
            html += `<div class="legend-item">
                <span class="legend-color" style="background-color: ${type.color}"></span>
                ${type.icon} ${type.name}
            </div>`;
        });
        html += '</div>';

        // Incident severity
        html += '<div class="legend-section"><strong>Incidents:</strong>';
        Object.entries(CONFIG.INCIDENT_SEVERITY).forEach(([key, severity]) => {
            html += `<div class="legend-item">
                <span class="legend-color" style="background-color: ${severity.color}"></span>
                ${severity.name}
            </div>`;
        });
        html += '</div>';

        return html;
    }

    /**
     * Add event listeners
     */
    addEventListeners() {
        // Map click event
        this.map.on('click', (e) => {
            this.onMapClick(e);
        });

        // Zoom event
        this.map.on('zoomend', () => {
            this.onZoomChange();
        });

        // Move event
        this.map.on('moveend', () => {
            this.onMapMove();
        });

        // Fit to vessels button event
        document.addEventListener('click', (e) => {
            if (e.target.matches('#fitToVesselsBtn') || e.target.closest('#fitToVesselsBtn')) {
                e.preventDefault();
                // Get current vessel data from the app
                if (window.mersApp && window.mersApp.lastVesselData) {
                    this.autoFitVessels(window.mersApp.lastVesselData);
                } else {
                    console.log('No vessel data available for fitting');
                }
            }
            
            // Center on GPS Vessels button event
            if (e.target.matches('#centerGPSVesselsBtn') || e.target.closest('#centerGPSVesselsBtn')) {
                e.preventDefault();
                this.centerOnGPSVessels();
            }
        });
    }

    /**
     * Load map data from API
     */
    async loadMapData() {
        if (!this.isInitialized) {
            console.log('Map not initialized yet, skipping data load');
            return;
        }

        try {
            console.log('Loading map data...');
            
            // Make API request for map data
            const response = await fetch(`${CONFIG.API_BASE_URL}/dashboard/map-data`);
            const data = await response.json();

            if (data.success && data.data) {
                console.log('Map data loaded successfully:', data.data);
                
                // Update vessels
                if (data.data.vessels) {
                    this.updateVessels(data.data.vessels);
                }

                // Update incidents
                if (data.data.incidents) {
                    this.updateIncidents(data.data.incidents);
                }

                // Update alerts
                if (data.data.alerts) {
                    this.updateAlerts(data.data.alerts);
                }

                // Store last update time
                this.lastUpdate = new Date();
                
                // Update status indicator if it exists
                const statusElement = document.getElementById('mapStatus');
                if (statusElement) {
                    statusElement.innerHTML = `<i class="fas fa-check-circle text-success"></i> Last updated: ${this.lastUpdate.toLocaleTimeString()}`;
                }

            } else {
                console.error('Failed to load map data:', data.message || 'Unknown error');
                this.showMapError('Failed to load map data: ' + (data.message || 'Unknown error'));
            }

        } catch (error) {
            console.error('Error loading map data:', error);
            this.showMapError('Network error loading map data: ' + error.message);
        }
    }

    /**
     * Update vessels on the map
     */
    updateVessels(vessels) {
        console.log('Updating vessels:', vessels);
        
        // Clear existing vessel markers and proximity warnings
        this.layers.vessels.clearLayers();
        this.markers.vessels.clear();
        this.removeProximityWarningBubbles();

        let seon101Vessel = null;

        vessels.forEach(vessel => {
            if (vessel.latitude && vessel.longitude) {
                const marker = this.createVesselMarker(vessel);
                if (marker) {
                    this.layers.vessels.addLayer(marker);
                    this.markers.vessels.set(vessel.vessel_id, marker);
                    
                    // Check if this is SEON101 for auto-zoom
                    if (vessel.vessel_name && vessel.vessel_name.toLowerCase() === 'seon101') {
                        seon101Vessel = vessel;
                    }
                }
            }
        });

        // Auto-zoom to show both GPS vessels with proximity warnings (only if user hasn't interacted)
        const gpsVessels = vessels.filter(v => 
            v.source !== 'fallback' && 
            ['decanter', 'seon101'].includes(v.vessel_name.toLowerCase())
        );

        // Check if we should auto-zoom
        const shouldAutoZoom = !this.userHasInteracted && 
                              (Date.now() - this.lastAutoZoomTime) > this.autoZoomCooldown;

        if (gpsVessels.length >= 2) {
            // Both vessels have GPS data
            if (shouldAutoZoom) {
                // Fit map to show both with wider view
                this.fitToShowBothVessels(gpsVessels);
                this.lastAutoZoomTime = Date.now();
            }
            
            // Always check for proximity and add warning bubbles (regardless of zoom)
            this.checkVesselProximity(gpsVessels);
        } else if (gpsVessels.length === 1 && shouldAutoZoom) {
            // Only one vessel has GPS data - center on it
            if (gpsVessels[0].vessel_name.toLowerCase() === 'seon101') {
                this.zoomToSEON101(gpsVessels[0]);
            } else {
                this.zoomToDecanter(gpsVessels[0]);
            }
            this.lastAutoZoomTime = Date.now();
        }

        console.log(`Added ${vessels.length} vessels to map`);
    }

    /**
     * Zoom map to SEON101's location
     */
    zoomToSEON101(vessel) {
        try {
            const lat = parseFloat(vessel.latitude);
            const lng = parseFloat(vessel.longitude);

            if (!isNaN(lat) && !isNaN(lng)) {
                // Set view to SEON101's location with appropriate zoom level
                this.map.setView([lat, lng], 12, {
                    animate: true,
                    duration: 1.5
                });

                console.log(`Auto-zoomed to SEON101 at: ${lat}, ${lng}`);
                
                // Update status to show auto-zoom
                const statusElement = document.getElementById('mapStatus');
                if (statusElement) {
                    statusElement.innerHTML = `<i class="fas fa-crosshairs text-success"></i> Centered on SEON101 (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
                }

                // Optional: Add a temporary highlight effect
                setTimeout(() => {
                    const marker = this.markers.vessels.get(vessel.vessel_id);
                    if (marker) {
                        // Briefly open popup to highlight the vessel
                        marker.openPopup();
                        setTimeout(() => {
                            marker.closePopup();
                        }, 3000);
                    }
                }, 500);
            }
        } catch (error) {
            console.error('Error zooming to SEON101:', error);
        }
    }

    /**
     * Zoom map to Decanter's location
     */
    zoomToDecanter(vessel) {
        try {
            const lat = parseFloat(vessel.latitude);
            const lng = parseFloat(vessel.longitude);

            if (!isNaN(lat) && !isNaN(lng)) {
                // Set view to Decanter's location with appropriate zoom level
                this.map.setView([lat, lng], 12, {
                    animate: true,
                    duration: 1.5
                });

                console.log(`Auto-zoomed to Decanter at: ${lat}, ${lng}`);
                
                // Update status to show auto-zoom
                const statusElement = document.getElementById('mapStatus');
                if (statusElement) {
                    statusElement.innerHTML = `<i class="fas fa-crosshairs text-success"></i> Centered on Decanter (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
                }

                // Optional: Add a temporary highlight effect
                setTimeout(() => {
                    const marker = this.markers.vessels.get(vessel.vessel_id);
                    if (marker) {
                        // Briefly open popup to highlight the vessel
                        marker.openPopup();
                        setTimeout(() => {
                            marker.closePopup();
                        }, 3000);
                    }
                }, 500);
            }
        } catch (error) {
            console.error('Error zooming to Decanter:', error);
        }
    }

    /**
     * Fit map to show both GPS vessels with wider view
     */
    fitToShowBothVessels(gpsVessels) {
        try {
            const bounds = L.latLngBounds();
            let validVessels = 0;

            gpsVessels.forEach(vessel => {
                const lat = parseFloat(vessel.latitude);
                const lng = parseFloat(vessel.longitude);

                if (!isNaN(lat) && !isNaN(lng)) {
                    bounds.extend([lat, lng]);
                    validVessels++;
                }
            });

            if (validVessels > 0) {
                // Fit bounds with extra padding for wider view
                this.map.fitBounds(bounds, {
                    padding: [100, 100], // Increased padding for wider view
                    animate: true,
                    duration: 1.5
                    // Removed maxZoom to allow flexible zooming
                });

                console.log(`Fitted map to show ${validVessels} GPS vessels with wider view`);
                
                // Update status to show both vessels
                const statusElement = document.getElementById('mapStatus');
                if (statusElement) {
                    const vesselNames = gpsVessels.map(v => v.vessel_name).join(' & ');
                    statusElement.innerHTML = `<i class="fas fa-expand text-success"></i> Monitoring ${vesselNames}`;
                }
            }
        } catch (error) {
            console.error('Error fitting to show both vessels:', error);
        }
    }

    /**
     * Check vessel proximity and add warning bubbles
     */
    checkVesselProximity(vessels) {
        try {
            // Calculate distance between vessels
            if (vessels.length < 2) return;

            const vessel1 = vessels[0];
            const vessel2 = vessels[1];

            const lat1 = parseFloat(vessel1.latitude);
            const lng1 = parseFloat(vessel1.longitude);
            const lat2 = parseFloat(vessel2.latitude);
            const lng2 = parseFloat(vessel2.longitude);

            if (isNaN(lat1) || isNaN(lng1) || isNaN(lat2) || isNaN(lng2)) return;

            // Calculate distance using Haversine formula (in meters)
            const distance = this.calculateDistance(lat1, lng1, lat2, lng2);
            
            console.log(`Distance between ${vessel1.vessel_name} and ${vessel2.vessel_name}: ${distance.toFixed(2)} meters`);

            // Define proximity threshold (e.g., 500 meters)
            const proximityThreshold = 500; // meters

            if (distance <= proximityThreshold) {
                console.log('Vessels are in close proximity - adding warning bubbles');
                
                // Add warning bubbles to both vessels
                this.addProximityWarningBubble(vessel1, distance);
                this.addProximityWarningBubble(vessel2, distance);
                
                // Update status to show proximity warning
                const statusElement = document.getElementById('mapStatus');
                if (statusElement) {
                    statusElement.innerHTML = `<i class="fas fa-exclamation-triangle text-warning"></i> Proximity Alert: ${distance.toFixed(0)}m apart`;
                }
            } else {
                // Remove any existing warning bubbles if vessels are far apart
                this.removeProximityWarningBubbles();
            }
        } catch (error) {
            console.error('Error checking vessel proximity:', error);
        }
    }

    /**
     * Calculate distance between two points using Haversine formula
     */
    calculateDistance(lat1, lng1, lat2, lng2) {
        const R = 6371000; // Earth's radius in meters
        const dLat = this.toRadians(lat2 - lat1);
        const dLng = this.toRadians(lng2 - lng1);
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
                Math.sin(dLng/2) * Math.sin(dLng/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        return R * c;
    }

    /**
     * Convert degrees to radians
     */
    toRadians(degrees) {
        return degrees * (Math.PI / 180);
    }

    /**
     * Add proximity warning bubble to vessel
     */
    addProximityWarningBubble(vessel, distance) {
        try {
            const lat = parseFloat(vessel.latitude);
            const lng = parseFloat(vessel.longitude);

            if (isNaN(lat) || isNaN(lng)) return;

            // Create flashing warning bubble
            const warningBubble = L.marker([lat, lng], {
                icon: L.divIcon({
                    html: `
                        <div class="proximity-warning-bubble" style="
                            position: relative;
                            width: 40px;
                            height: 40px;
                            background: rgba(255, 71, 87, 0.9);
                            border: 3px solid #ff4757;
                            border-radius: 50%;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            color: white;
                            font-weight: bold;
                            font-size: 18px;
                            box-shadow: 0 0 20px rgba(255, 71, 87, 0.6);
                            animation: proximityFlash 1s infinite alternate;
                            z-index: 1000;
                        ">
                            ⚠
                        </div>
                    `,
                    iconSize: [40, 40],
                    iconAnchor: [20, 20],
                    className: 'proximity-warning-marker'
                }),
                zIndexOffset: 1000
            });

            // Add popup with proximity information
            warningBubble.bindPopup(`
                <div class="proximity-warning-popup">
                    <h6 class="text-danger mb-2">
                        <i class="fas fa-exclamation-triangle me-2"></i>
                        Proximity Warning
                    </h6>
                    <p class="mb-1"><strong>Vessel:</strong> ${vessel.vessel_name}</p>
                    <p class="mb-1"><strong>Distance:</strong> ${distance.toFixed(0)} meters</p>
                    <p class="mb-0 text-warning">
                        <small><i class="fas fa-info-circle me-1"></i>
                        Vessels are within proximity threshold</small>
                    </p>
                </div>
            `, {
                className: 'proximity-warning-popup-content'
            });

            // Add to map
            warningBubble.addTo(this.map);

            // Store reference for removal
            if (!this.proximityWarnings) {
                this.proximityWarnings = [];
            }
            this.proximityWarnings.push(warningBubble);

            console.log(`Added proximity warning bubble for ${vessel.vessel_name}`);
        } catch (error) {
            console.error('Error adding proximity warning bubble:', error);
        }
    }

    /**
     * Remove all proximity warning bubbles
     */
    removeProximityWarningBubbles() {
        if (this.proximityWarnings) {
            this.proximityWarnings.forEach(warning => {
                this.map.removeLayer(warning);
            });
            this.proximityWarnings = [];
        }
    }

    /**
     * Reset auto-zoom behavior (called manually by user)
     */
    resetAutoZoom() {
        this.userHasInteracted = false;
        this.lastAutoZoomTime = 0;
        console.log('Auto-zoom behavior reset by user');
        
        // Update status
        const statusElement = document.getElementById('mapStatus');
        if (statusElement) {
            statusElement.innerHTML = '<i class="fas fa-sync text-info"></i> Auto-zoom re-enabled';
        }
        
        // Immediately try to auto-zoom to vessels
        this.centerOnGPSVessels();
    }

    /**
     * Enable flexible zoom mode (disable auto-zoom permanently until reset)
     */
    enableFlexibleZoom() {
        this.userHasInteracted = true;
        console.log('Flexible zoom mode enabled - auto-zoom disabled');
        
        // Update status
        const statusElement = document.getElementById('mapStatus');
        if (statusElement) {
            statusElement.innerHTML = '<i class="fas fa-hand-paper text-warning"></i> Manual zoom control active';
        }
    }

    /**
     * Center on GPS vessels manually (called by button click)
     */
    centerOnGPSVessels() {
        // Find GPS vessels in current markers
        const gpsVessels = [];
        
        this.markers.vessels.forEach((marker, vesselId) => {
            const vesselName = marker.options.vesselName;
            if (vesselName && ['decanter', 'seon101'].includes(vesselName.toLowerCase())) {
                const latLng = marker.getLatLng();
                gpsVessels.push({
                    vessel_id: vesselId,
                    vessel_name: vesselName,
                    latitude: latLng.lat,
                    longitude: latLng.lng,
                    source: 'manual'
                });
            }
        });

        if (gpsVessels.length >= 2) {
            // Multiple GPS vessels - fit to show both with wider view
            this.fitToShowBothVessels(gpsVessels);
            
            // Check proximity and add warning bubbles
            this.checkVesselProximity(gpsVessels);
        } else if (gpsVessels.length === 1) {
            // Single GPS vessel - center on it
            if (gpsVessels[0].vessel_name.toLowerCase() === 'seon101') {
                this.zoomToSEON101(gpsVessels[0]);
            } else {
                this.zoomToDecanter(gpsVessels[0]);
            }
        } else {
            // No GPS vessels found - try to reload data
            console.log('No GPS vessels found in current markers, reloading data...');
            
            const statusElement = document.getElementById('mapStatus');
            if (statusElement) {
                statusElement.innerHTML = `<i class="fas fa-search text-warning"></i> Searching for GPS vessels...`;
            }
            
            this.loadMapData().then(() => {
                // After reload, try again
                setTimeout(() => {
                    this.centerOnGPSVessels();
                }, 1000);
            });
        }
    }

    /**
     * Create vessel marker
     */
    createVesselMarker(vessel) {
        try {
            const lat = parseFloat(vessel.latitude);
            const lng = parseFloat(vessel.longitude);

            if (isNaN(lat) || isNaN(lng)) {
                console.warn('Invalid coordinates for vessel:', vessel);
                return null;
            }

            // Create custom icon
            const vesselIcon = L.divIcon({
                className: 'vessel-marker',
                html: `
                    <div class="vessel-icon" style="
                        background-color: #007bff;
                        border: 2px solid white;
                        border-radius: 50%;
                        width: 20px;
                        height: 20px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        color: white;
                        font-size: 10px;
                        font-weight: bold;
                        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                    ">
                        🚢
                    </div>
                `,
                iconSize: [20, 20],
                iconAnchor: [10, 10]
            });

            // Create marker
            const marker = L.marker([lat, lng], { 
                icon: vesselIcon,
                vesselName: vessel.vessel_name // Store vessel name for identification
            });

            // Create popup content
            const popupContent = `
                <div class="vessel-popup">
                    <h6><strong>${vessel.vessel_name}</strong></h6>
                    <p><strong>Type:</strong> ${vessel.vessel_type || 'Unknown'}</p>
                    <p><strong>Position:</strong> ${lat.toFixed(6)}, ${lng.toFixed(6)}</p>
                    <p><strong>Speed:</strong> ${vessel.speed_knots || 0} knots</p>
                    <p><strong>Satellites:</strong> ${vessel.satellites || 'N/A'}</p>
                    <p><strong>Source:</strong> ${vessel.source || 'Unknown'}</p>
                    <p><strong>Last Update:</strong> ${vessel.last_position_update ? new Date(vessel.last_position_update).toLocaleString() : 'N/A'}</p>
                </div>
            `;

            marker.bindPopup(popupContent);

            return marker;

        } catch (error) {
            console.error('Error creating vessel marker:', error);
            return null;
        }
    }

    /**
     * Update incidents on the map
     */
    updateIncidents(incidents) {
        // Clear existing incident markers
        this.layers.incidents.clearLayers();
        this.markers.incidents.clear();

        incidents.forEach(incident => {
            if (incident.latitude && incident.longitude) {
                const marker = this.createIncidentMarker(incident);
                if (marker) {
                    this.layers.incidents.addLayer(marker);
                    this.markers.incidents.set(incident.id, marker);
                }
            }
        });
    }

    /**
     * Create incident marker
     */
    createIncidentMarker(incident) {
        try {
            const lat = parseFloat(incident.latitude);
            const lng = parseFloat(incident.longitude);

            if (isNaN(lat) || isNaN(lng)) {
                return null;
            }

            const incidentIcon = L.divIcon({
                className: 'incident-marker',
                html: `
                    <div style="
                        background-color: #dc3545;
                        border: 2px solid white;
                        border-radius: 50%;
                        width: 16px;
                        height: 16px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        color: white;
                        font-size: 8px;
                    ">
                        ⚠️
                    </div>
                `,
                iconSize: [16, 16],
                iconAnchor: [8, 8]
            });

            const marker = L.marker([lat, lng], { icon: incidentIcon });
            
            const popupContent = `
                <div class="incident-popup">
                    <h6><strong>Incident #${incident.id}</strong></h6>
                    <p><strong>Type:</strong> ${incident.type}</p>
                    <p><strong>Severity:</strong> ${incident.severity}</p>
                    <p><strong>Description:</strong> ${incident.description}</p>
                </div>
            `;

            marker.bindPopup(popupContent);
            return marker;

        } catch (error) {
            console.error('Error creating incident marker:', error);
            return null;
        }
    }

    /**
     * Update alerts on the map
     */
    updateAlerts(alerts) {
        // Clear existing alert markers
        this.layers.alerts.clearLayers();
        this.markers.alerts.clear();

        alerts.forEach(alert => {
            if (alert.latitude && alert.longitude) {
                const marker = this.createAlertMarker(alert);
                if (marker) {
                    this.layers.alerts.addLayer(marker);
                    this.markers.alerts.set(alert.id, marker);
                }
            }
        });
    }

    /**
     * Create alert marker
     */
    createAlertMarker(alert) {
        try {
            const lat = parseFloat(alert.latitude);
            const lng = parseFloat(alert.longitude);

            if (isNaN(lat) || isNaN(lng)) {
                return null;
            }

            const alertIcon = L.divIcon({
                className: 'alert-marker',
                html: `
                    <div style="
                        background-color: #ffc107;
                        border: 2px solid white;
                        border-radius: 50%;
                        width: 14px;
                        height: 14px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        color: black;
                        font-size: 8px;
                    ">
                        🔔
                    </div>
                `,
                iconSize: [14, 14],
                iconAnchor: [7, 7]
            });

            const marker = L.marker([lat, lng], { icon: alertIcon });
            
            const popupContent = `
                <div class="alert-popup">
                    <h6><strong>Alert #${alert.id}</strong></h6>
                    <p><strong>Type:</strong> ${alert.type}</p>
                    <p><strong>Priority:</strong> ${alert.priority}</p>
                    <p><strong>Message:</strong> ${alert.message}</p>
                </div>
            `;

            marker.bindPopup(popupContent);
            return marker;

        } catch (error) {
            console.error('Error creating alert marker:', error);
            return null;
        }
    }

    /**
     * Show map error
     */
    showMapError(message) {
        const statusElement = document.getElementById('mapStatus');
        if (statusElement) {
            statusElement.innerHTML = `<i class="fas fa-exclamation-triangle text-danger"></i> ${message}`;
        }
        console.error('Map error:', message);
    }
    onMapClick(e) {
        const { lat, lng } = e.latlng;
        console.log(`Map clicked at: ${lat.toFixed(6)}, ${lng.toFixed(6)}`);
        
        // Show context menu or coordinates
        this.showCoordinatesPopup(lat, lng, e.containerPoint);
    }

    /**
     * Handle zoom change events
     */
    onZoomChange() {
        const zoom = this.map.getZoom();
        console.log(`Map zoom changed to: ${zoom}`);
        
        // Adjust marker sizes based on zoom level
        this.adjustMarkerSizes(zoom);
    }

    /**
     * Handle map move events
     */
    onMapMove() {
        const center = this.map.getCenter();
        const bounds = this.map.getBounds();
        
        // Load data for visible area if needed
        this.loadVisibleAreaData(bounds);
    }

    /**
     * Show coordinates popup
     */
    showCoordinatesPopup(lat, lng, point) {
        const popup = L.popup()
            .setLatLng([lat, lng])
            .setContent(`
                <div class="coordinate-popup">
                    <strong>Coordinates:</strong><br>
                    Lat: ${lat.toFixed(6)}<br>
                    Lng: ${lng.toFixed(6)}<br>
                    <button class="btn btn-sm btn-primary mt-2" onclick="mapManager.createIncidentHere(${lat}, ${lng})">
                        <i class="fas fa-exclamation-triangle me-1"></i>Report Incident
                    </button>
                </div>
            `)
            .openOn(this.map);
    }

    /**
     * Set map view (vessels, incidents, alerts)
     */
    setView(view) {
        if (this.currentView === view) return;

        // Hide current layer
        if (this.layers[this.currentView]) {
            this.map.removeLayer(this.layers[this.currentView]);
        }

        // Show new layer
        if (this.layers[view]) {
            this.map.addLayer(this.layers[view]);
        }

        this.currentView = view;
        console.log(`Map view changed to: ${view}`);
    }

    /**
     * Add vessel marker to map
     */
    addVesselMarker(vessel) {
        if (!vessel.current_position) return;

        const { latitude, longitude } = vessel.current_position;
        const vesselType = CONFIG.VESSEL_TYPES[vessel.vessel_type] || CONFIG.VESSEL_TYPES.other;

        // Create custom icon
        const icon = this.createVesselIcon(vessel);

        // Create marker
        const marker = L.marker([latitude, longitude], { icon })
            .bindPopup(this.createVesselPopup(vessel))
            .bindTooltip(vessel.vessel_name, { 
                permanent: false, 
                direction: 'top',
                offset: [0, -10]
            });

        // Add click event
        marker.on('click', () => {
            this.onVesselMarkerClick(vessel);
        });

        // Add to layer and store reference
        marker.addTo(this.layers.vessels);
        this.markers.vessels.set(vessel.vessel_id, marker);

        return marker;
    }

    /**
     * Create vessel icon based on type and status
     */
    createVesselIcon(vessel) {
        const vesselType = CONFIG.VESSEL_TYPES[vessel.vessel_type] || CONFIG.VESSEL_TYPES.other;
        const status = vessel.current_position?.navigation_status || 'under_way';
        const statusConfig = CONFIG.NAVIGATION_STATUS[status] || CONFIG.NAVIGATION_STATUS.under_way;

        // Determine icon color based on status
        let iconColor = vesselType.color;
        if (status === 'aground' || status === 'not_under_command') {
            iconColor = '#dc3545'; // Red for emergency situations
        }

        // Create HTML for custom icon
        const iconHtml = `
            <div class="vessel-marker" style="background-color: ${iconColor}">
                <i class="fas fa-ship"></i>
                ${vessel.current_position?.heading_degrees ? 
                    `<div class="vessel-heading" style="transform: rotate(${vessel.current_position.heading_degrees}deg)">
                        <i class="fas fa-arrow-up"></i>
                    </div>` : ''
                }
            </div>
        `;

        return L.divIcon({
            html: iconHtml,
            className: 'custom-vessel-icon',
            iconSize: [30, 30],
            iconAnchor: [15, 15]
        });
    }

    /**
     * Create vessel popup content
     */
    createVesselPopup(vessel) {
        const pos = vessel.current_position;
        const vesselType = CONFIG.VESSEL_TYPES[vessel.vessel_type] || CONFIG.VESSEL_TYPES.other;
        const status = CONFIG.NAVIGATION_STATUS[pos?.navigation_status] || CONFIG.NAVIGATION_STATUS.under_way;

        return `
            <div class="vessel-popup">
                <h6><i class="fas fa-ship me-2"></i>${vessel.vessel_name}</h6>
                <table class="table table-sm">
                    <tr><td><strong>Call Sign:</strong></td><td>${vessel.call_sign || 'N/A'}</td></tr>
                    <tr><td><strong>MMSI:</strong></td><td>${vessel.mmsi || 'N/A'}</td></tr>
                    <tr><td><strong>Type:</strong></td><td>${vesselType.icon} ${vesselType.name}</td></tr>
                    <tr><td><strong>Status:</strong></td><td>
                        <span class="badge" style="background-color: ${status.color}">${status.name}</span>
                    </td></tr>
                    ${pos ? `
                        <tr><td><strong>Speed:</strong></td><td>${pos.speed_knots ? pos.speed_knots.toFixed(1) + ' kts' : 'N/A'}</td></tr>
                        <tr><td><strong>Course:</strong></td><td>${pos.course_degrees ? pos.course_degrees.toFixed(0) + '°' : 'N/A'}</td></tr>
                        <tr><td><strong>Last Update:</strong></td><td>${new Date(pos.timestamp).toLocaleString()}</td></tr>
                    ` : ''}
                </table>
                <div class="popup-actions">
                    <button class="btn btn-sm btn-primary" onclick="mapManager.showVesselDetails(${vessel.vessel_id})">
                        <i class="fas fa-info-circle me-1"></i>Details
                    </button>
                    <button class="btn btn-sm btn-success" onclick="mapManager.contactVessel(${vessel.vessel_id})">
                        <i class="fas fa-radio me-1"></i>Contact
                    </button>
                </div>
            </div>
        `;
    }

    /**
     * Update vessel position
     */
    updateVesselPosition(vesselData) {
        const marker = this.markers.vessels.get(vesselData.vesselId);
        if (marker) {
            // Update marker position
            marker.setLatLng([vesselData.latitude, vesselData.longitude]);
            
            // Update icon if heading changed
            if (vesselData.headingDegrees !== undefined) {
                const vessel = { 
                    vessel_id: vesselData.vesselId,
                    vessel_name: vesselData.vesselName,
                    call_sign: vesselData.callSign,
                    vessel_type: 'cargo', // Default, should be passed in data
                    current_position: {
                        latitude: vesselData.latitude,
                        longitude: vesselData.longitude,
                        heading_degrees: vesselData.headingDegrees,
                        navigation_status: vesselData.navigationStatus
                    }
                };
                marker.setIcon(this.createVesselIcon(vessel));
            }
        }
    }

    /**
     * Add incident marker to map
     */
    addIncidentMarker(incident) {
        if (!incident.latitude || !incident.longitude) return;

        const severity = CONFIG.INCIDENT_SEVERITY[incident.severity] || CONFIG.INCIDENT_SEVERITY.medium;
        const incidentType = CONFIG.INCIDENT_TYPES[incident.incident_type] || CONFIG.INCIDENT_TYPES.other;

        // Create custom icon
        const icon = L.divIcon({
            html: `
                <div class="incident-marker" style="background-color: ${severity.color}">
                    <i class="fas fa-${incidentType.icon}"></i>
                </div>
            `,
            className: 'custom-incident-icon',
            iconSize: [25, 25],
            iconAnchor: [12.5, 12.5]
        });

        // Create marker
        const marker = L.marker([incident.latitude, incident.longitude], { icon })
            .bindPopup(this.createIncidentPopup(incident))
            .bindTooltip(`${incident.incident_number}: ${incidentType.name}`, { 
                permanent: false, 
                direction: 'top' 
            });

        // Add click event
        marker.on('click', () => {
            this.onIncidentMarkerClick(incident);
        });

        // Add to layer and store reference
        marker.addTo(this.layers.incidents);
        this.markers.incidents.set(incident.incident_id, marker);

        return marker;
    }

    /**
     * Create incident popup content
     */
    createIncidentPopup(incident) {
        const severity = CONFIG.INCIDENT_SEVERITY[incident.severity] || CONFIG.INCIDENT_SEVERITY.medium;
        const incidentType = CONFIG.INCIDENT_TYPES[incident.incident_type] || CONFIG.INCIDENT_TYPES.other;
        const status = CONFIG.INCIDENT_STATUS[incident.status] || CONFIG.INCIDENT_STATUS.reported;

        return `
            <div class="incident-popup">
                <h6><i class="fas fa-${incidentType.icon} me-2"></i>${incident.incident_number}</h6>
                <table class="table table-sm">
                    <tr><td><strong>Type:</strong></td><td>${incidentType.name}</td></tr>
                    <tr><td><strong>Severity:</strong></td><td>
                        <span class="badge" style="background-color: ${severity.color}">${severity.name}</span>
                    </td></tr>
                    <tr><td><strong>Status:</strong></td><td>
                        <span class="badge" style="background-color: ${status.color}">${status.name}</span>
                    </td></tr>
                    <tr><td><strong>Occurred:</strong></td><td>${new Date(incident.occurred_at).toLocaleString()}</td></tr>
                    ${incident.casualties > 0 ? `<tr><td><strong>Casualties:</strong></td><td>${incident.casualties}</td></tr>` : ''}
                </table>
                <p><strong>Description:</strong><br>${incident.description}</p>
                <div class="popup-actions">
                    <button class="btn btn-sm btn-primary" onclick="mapManager.showIncidentDetails(${incident.incident_id})">
                        <i class="fas fa-info-circle me-1"></i>Details
                    </button>
                    <button class="btn btn-sm btn-warning" onclick="mapManager.updateIncidentStatus(${incident.incident_id})">
                        <i class="fas fa-edit me-1"></i>Update
                    </button>
                </div>
            </div>
        `;
    }

    /**
     * Add alert marker to map
     */
    addAlertMarker(alert) {
        if (!alert.latitude || !alert.longitude) return;

        const alertType = CONFIG.ALERT_TYPES[alert.alert_type] || CONFIG.ALERT_TYPES.information;
        const priority = CONFIG.ALERT_PRIORITY[alert.priority] || CONFIG.ALERT_PRIORITY.normal;

        // Create custom icon
        const icon = L.divIcon({
            html: `
                <div class="alert-marker ${alert.priority}" style="background-color: ${priority.color}">
                    <i class="fas fa-${alertType.icon}"></i>
                </div>
            `,
            className: 'custom-alert-icon',
            iconSize: [20, 20],
            iconAnchor: [10, 10]
        });

        // Create marker
        const marker = L.marker([alert.latitude, alert.longitude], { icon })
            .bindPopup(this.createAlertPopup(alert))
            .bindTooltip(alert.title, { 
                permanent: false, 
                direction: 'top' 
            });

        // Add radius circle if specified
        if (alert.radius_km && alert.radius_km > 0) {
            const circle = L.circle([alert.latitude, alert.longitude], {
                radius: alert.radius_km * 1000, // Convert to meters
                fillColor: priority.color,
                fillOpacity: 0.1,
                color: priority.color,
                weight: 2,
                opacity: 0.5
            }).addTo(this.layers.alerts);

            // Store circle reference with marker
            marker._alertCircle = circle;
        }

        // Add click event
        marker.on('click', () => {
            this.onAlertMarkerClick(alert);
        });

        // Add to layer and store reference
        marker.addTo(this.layers.alerts);
        this.markers.alerts.set(alert.alert_id, marker);

        return marker;
    }

    /**
     * Create alert popup content
     */
    createAlertPopup(alert) {
        const alertType = CONFIG.ALERT_TYPES[alert.alert_type] || CONFIG.ALERT_TYPES.information;
        const priority = CONFIG.ALERT_PRIORITY[alert.priority] || CONFIG.ALERT_PRIORITY.normal;

        return `
            <div class="alert-popup">
                <h6><i class="fas fa-${alertType.icon} me-2"></i>${alert.title}</h6>
                <table class="table table-sm">
                    <tr><td><strong>Type:</strong></td><td>${alertType.name}</td></tr>
                    <tr><td><strong>Priority:</strong></td><td>
                        <span class="badge" style="background-color: ${priority.color}">${priority.name}</span>
                    </td></tr>
                    <tr><td><strong>Created:</strong></td><td>${new Date(alert.created_at).toLocaleString()}</td></tr>
                    ${alert.expires_at ? `<tr><td><strong>Expires:</strong></td><td>${new Date(alert.expires_at).toLocaleString()}</td></tr>` : ''}
                    ${alert.radius_km ? `<tr><td><strong>Radius:</strong></td><td>${alert.radius_km} km</td></tr>` : ''}
                </table>
                <p><strong>Message:</strong><br>${alert.message}</p>
                <div class="popup-actions">
                    <button class="btn btn-sm btn-success" onclick="mapManager.acknowledgeAlert(${alert.alert_id})">
                        <i class="fas fa-check me-1"></i>Acknowledge
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="mapManager.deactivateAlert(${alert.alert_id})">
                        <i class="fas fa-times me-1"></i>Deactivate
                    </button>
                </div>
            </div>
        `;
    }

    /**
     * Clear all markers of a specific type
     */
    clearMarkers(type = null) {
        if (type) {
            this.layers[type].clearLayers();
            this.markers[type].clear();
        } else {
            // Clear all markers
            Object.keys(this.layers).forEach(layerType => {
                this.layers[layerType].clearLayers();
                this.markers[layerType].clear();
            });
        }
    }

    /**
     * Fit map to show all markers
     */
    fitToMarkers(type = null) {
        const layers = type ? [this.layers[type]] : Object.values(this.layers);
        const group = new L.featureGroup(layers);
        
        if (group.getLayers().length > 0) {
            this.map.fitBounds(group.getBounds(), { padding: [20, 20] });
        }
    }

    /**
     * Event handlers for marker clicks
     */
    onVesselMarkerClick(vessel) {
        console.log('Vessel marker clicked:', vessel);
        // Additional vessel-specific actions
    }

    onIncidentMarkerClick(incident) {
        console.log('Incident marker clicked:', incident);
        // Additional incident-specific actions
    }

    onAlertMarkerClick(alert) {
        console.log('Alert marker clicked:', alert);
        // Additional alert-specific actions
    }

    /**
     * Action methods called from popups
     */
    showVesselDetails(vesselId) {
        console.log('Show vessel details:', vesselId);
        // TODO: Implement vessel details modal
    }

    contactVessel(vesselId) {
        console.log('Contact vessel:', vesselId);
        // TODO: Implement vessel communication
    }

    showIncidentDetails(incidentId) {
        console.log('Show incident details:', incidentId);
        // TODO: Implement incident details modal
    }

    updateIncidentStatus(incidentId) {
        console.log('Update incident status:', incidentId);
        // TODO: Implement incident status update
    }

    acknowledgeAlert(alertId) {
        console.log('Acknowledge alert:', alertId);
        // TODO: Implement alert acknowledgment
    }

    deactivateAlert(alertId) {
        console.log('Deactivate alert:', alertId);
        // TODO: Implement alert deactivation
    }

    createIncidentHere(lat, lng) {
        console.log('Create incident at:', lat, lng);
        // TODO: Implement incident creation at coordinates
    }

    /**
     * Utility methods
     */
    adjustMarkerSizes(zoom) {
        // Adjust marker sizes based on zoom level
        const scale = Math.max(0.5, Math.min(2, zoom / 10));
        
        // Apply scaling to custom CSS or recreate icons
        // This is a placeholder for marker size adjustment
    }

    loadVisibleAreaData(bounds) {
        // Load data for visible map area
        // This could trigger API calls to get vessels/incidents in the visible bounds
        console.log('Loading data for bounds:', bounds);
    }

    /**
     * Get map center and bounds
     */
    getMapInfo() {
        return {
            center: this.map.getCenter(),
            bounds: this.map.getBounds(),
            zoom: this.map.getZoom()
        };
    }

    /**
     * Set map center and zoom
     */
    setMapView(lat, lng, zoom = null) {
        if (zoom) {
            this.map.setView([lat, lng], zoom);
        } else {
            this.map.panTo([lat, lng]);
        }
    }

    /**
     * Auto-fit map to show all vessels with appropriate zoom and center
     */
    autoFitVessels(vessels) {
        if (!vessels || vessels.length === 0) {
            console.log('No vessels to fit map to');
            return;
        }

        // Filter vessels that have valid coordinates
        const validVessels = vessels.filter(vessel => 
            vessel.latitude !== null && 
            vessel.longitude !== null && 
            vessel.latitude !== undefined && 
            vessel.longitude !== undefined
        );

        if (validVessels.length === 0) {
            console.log('No vessels with valid coordinates found');
            return;
        }

        if (validVessels.length === 1) {
            // Single vessel - center on it with reasonable zoom
            const vessel = validVessels[0];
            this.map.setView([vessel.latitude, vessel.longitude], 15);
            console.log(`Centered map on single vessel: ${vessel.vessel_name} at ${vessel.latitude}, ${vessel.longitude}`);
            return;
        }

        // Multiple vessels - calculate bounds and fit
        const latLngs = validVessels.map(vessel => [vessel.latitude, vessel.longitude]);
        const bounds = L.latLngBounds(latLngs);
        
        // Fit bounds with some padding
        this.map.fitBounds(bounds, {
            padding: [20, 20], // Add 20px padding
            maxZoom: 16, // Don't zoom in too close
            animate: true
        });

        console.log(`Auto-fit map to ${validVessels.length} vessels`);
        
        // Log vessel positions for debugging
        validVessels.forEach(vessel => {
            console.log(`  ${vessel.vessel_name}: ${vessel.latitude}, ${vessel.longitude}`);
        });
    }

    /**
     * Check if vessels are currently visible and auto-fit if needed
     */
    checkAndAutoFit(vessels) {
        if (!vessels || vessels.length === 0) {
            return;
        }

        // Check if any vessels have been added since last update
        const currentVesselCount = this.markers.vessels.size;
        const newVesselCount = vessels.length;

        // If we have vessels and this is the first time loading or we have new vessels
        if (newVesselCount > 0 && (currentVesselCount === 0 || newVesselCount !== currentVesselCount)) {
            // Delay auto-fit slightly to ensure markers are rendered
            setTimeout(() => {
                this.autoFitVessels(vessels);
            }, 500);
        }
    }

    /**
     * Destroy map instance
     */
    destroy() {
        if (this.map) {
            this.map.remove();
            this.map = null;
            this.isInitialized = false;
        }
    }
}

// Global map manager instance
let mapManager = null;

// Initialize map when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    // Map will be initialized by the main app
});
