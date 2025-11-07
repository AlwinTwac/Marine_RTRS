/**
 * Maritime Emergency Response System - Configuration
 * Global configuration settings for the web interface
 */

const CONFIG = {
    // API Configuration
    API_BASE_URL: 'http://localhost:8080/api/v1',
    API_TIMEOUT: 30000,
    API_RETRY_ATTEMPTS: 3,
    API_RETRY_DELAY: 1000,

    // WebSocket Configuration
    WEBSOCKET_URL: 'ws://localhost:8081/ws',
    WEBSOCKET_RECONNECT_INTERVAL: 5000,
    WEBSOCKET_MAX_RECONNECT_ATTEMPTS: 10,

    // Map Configuration
    MAP_DEFAULT_CENTER: [40.7128, -74.0060], // New York Harbor
    MAP_DEFAULT_ZOOM: 10,
    MAP_MIN_ZOOM: 3,
    MAP_MAX_ZOOM: 18,
    MAP_TILE_URL: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    MAP_ATTRIBUTION: '© OpenStreetMap contributors',

    // Map Layers
    MAP_LAYERS: {
        vessels: {
            name: 'Vessels',
            enabled: true,
            color: '#007bff',
            icon: 'ship'
        },
        incidents: {
            name: 'Incidents',
            enabled: true,
            color: '#dc3545',
            icon: 'exclamation-triangle'
        },
        alerts: {
            name: 'Alerts',
            enabled: true,
            color: '#ffc107',
            icon: 'bell'
        },
        geofences: {
            name: 'Geofences',
            enabled: true,
            color: '#6c757d',
            icon: 'draw-polygon'
        }
    },

    // Vessel Configuration
    VESSEL_TYPES: {
        cargo: { name: 'Cargo', color: '#007bff', icon: '🚢' },
        passenger: { name: 'Passenger', color: '#28a745', icon: '🛳️' },
        tanker: { name: 'Tanker', color: '#dc3545', icon: '🛢️' },
        fishing: { name: 'Fishing', color: '#17a2b8', icon: '🎣' },
        military: { name: 'Military', color: '#6c757d', icon: '⚓' },
        pleasure: { name: 'Pleasure', color: '#fd7e14', icon: '⛵' },
        other: { name: 'Other', color: '#6f42c1', icon: '🚤' }
    },

    NAVIGATION_STATUS: {
        under_way: { name: 'Under Way', color: '#28a745' },
        anchored: { name: 'Anchored', color: '#ffc107' },
        not_under_command: { name: 'Not Under Command', color: '#dc3545' },
        restricted_maneuverability: { name: 'Restricted Maneuverability', color: '#fd7e14' },
        constrained_by_draft: { name: 'Constrained by Draft', color: '#6c757d' },
        moored: { name: 'Moored', color: '#17a2b8' },
        aground: { name: 'Aground', color: '#dc3545' },
        fishing: { name: 'Fishing', color: '#20c997' },
        under_way_sailing: { name: 'Under Way Sailing', color: '#6f42c1' }
    },

    // Incident Configuration
    INCIDENT_TYPES: {
        collision: { name: 'Collision', color: '#dc3545', icon: 'car-crash' },
        grounding: { name: 'Grounding', color: '#fd7e14', icon: 'anchor' },
        fire: { name: 'Fire', color: '#dc3545', icon: 'fire' },
        flooding: { name: 'Flooding', color: '#17a2b8', icon: 'water' },
        man_overboard: { name: 'Man Overboard', color: '#dc3545', icon: 'life-ring' },
        medical_emergency: { name: 'Medical Emergency', color: '#dc3545', icon: 'heartbeat' },
        mechanical_failure: { name: 'Mechanical Failure', color: '#ffc107', icon: 'wrench' },
        piracy: { name: 'Piracy', color: '#dc3545', icon: 'skull-crossbones' },
        weather: { name: 'Weather', color: '#6c757d', icon: 'cloud-rain' },
        other: { name: 'Other', color: '#6f42c1', icon: 'exclamation-triangle' }
    },

    INCIDENT_SEVERITY: {
        low: { name: 'Low', color: '#28a745', priority: 1 },
        medium: { name: 'Medium', color: '#ffc107', priority: 2 },
        high: { name: 'High', color: '#fd7e14', priority: 3 },
        critical: { name: 'Critical', color: '#dc3545', priority: 4 }
    },

    INCIDENT_STATUS: {
        reported: { name: 'Reported', color: '#ffc107' },
        acknowledged: { name: 'Acknowledged', color: '#17a2b8' },
        responding: { name: 'Responding', color: '#fd7e14' },
        resolved: { name: 'Resolved', color: '#28a745' },
        closed: { name: 'Closed', color: '#6c757d' }
    },

    // Alert Configuration
    ALERT_TYPES: {
        emergency: { name: 'Emergency', color: '#dc3545', icon: 'exclamation-triangle' },
        warning: { name: 'Warning', color: '#ffc107', icon: 'exclamation-circle' },
        information: { name: 'Information', color: '#17a2b8', icon: 'info-circle' },
        test: { name: 'Test', color: '#6c757d', icon: 'flask' }
    },

    ALERT_PRIORITY: {
        low: { name: 'Low', color: '#6c757d' },
        normal: { name: 'Normal', color: '#17a2b8' },
        high: { name: 'High', color: '#fd7e14' },
        urgent: { name: 'Urgent', color: '#dc3545' }
    },

    // User Roles
    USER_ROLES: {
        admin: { name: 'Administrator', color: '#dc3545' },
        operator: { name: 'Operator', color: '#007bff' },
        captain: { name: 'Captain', color: '#28a745' },
        coast_guard: { name: 'Coast Guard', color: '#fd7e14' },
        port_authority: { name: 'Port Authority', color: '#6f42c1' }
    },

    // Communication Configuration
    MESSAGE_TYPES: {
        text: { name: 'Text Message', icon: 'comment' },
        voice: { name: 'Voice Message', icon: 'microphone' },
        file: { name: 'File Attachment', icon: 'file' },
        emergency: { name: 'Emergency Broadcast', icon: 'bullhorn' }
    },

    // Geofence Configuration
    GEOFENCE_TYPES: {
        restricted: { name: 'Restricted Area', color: '#dc3545' },
        hazardous: { name: 'Hazardous Area', color: '#fd7e14' },
        port: { name: 'Port Area', color: '#28a745' },
        anchorage: { name: 'Anchorage Area', color: '#17a2b8' },
        traffic_separation: { name: 'Traffic Separation', color: '#6f42c1' },
        military: { name: 'Military Area', color: '#6c757d' }
    },

    // UI Configuration
    REFRESH_INTERVALS: {
        dashboard: 30000,    // 30 seconds
        vessels: 15000,      // 15 seconds
        incidents: 10000,    // 10 seconds
        alerts: 5000,        // 5 seconds
        communications: 5000 // 5 seconds
    },

    PAGINATION: {
        defaultPageSize: 25,
        pageSizeOptions: [10, 25, 50, 100],
        maxPageSize: 100
    },

    // Date/Time Configuration
    DATE_FORMAT: 'YYYY-MM-DD',
    TIME_FORMAT: 'HH:mm:ss',
    DATETIME_FORMAT: 'YYYY-MM-DD HH:mm:ss',
    TIMEZONE: 'UTC',

    // Notification Configuration
    NOTIFICATIONS: {
        position: 'top-right',
        autoClose: 5000,
        showProgress: true,
        pauseOnHover: true
    },

    // File Upload Configuration
    UPLOAD: {
        maxFileSize: 10 * 1024 * 1024, // 10MB
        allowedTypes: ['jpg', 'jpeg', 'png', 'pdf', 'doc', 'docx', 'txt'],
        maxFiles: 5
    },

    // Performance Configuration
    PERFORMANCE: {
        debounceDelay: 300,
        throttleDelay: 100,
        maxMapMarkers: 1000,
        maxTableRows: 500
    },

    // Security Configuration
    SECURITY: {
        tokenRefreshThreshold: 300000, // 5 minutes
        sessionTimeout: 3600000,       // 1 hour
        maxLoginAttempts: 5,
        lockoutDuration: 900000        // 15 minutes
    },

    // Feature Flags
    FEATURES: {
        realTimeTracking: true,
        voiceCommunications: false,
        weatherIntegration: true,
        aisIntegration: true,
        satelliteImagery: false,
        predictiveAnalytics: false,
        mobileApp: true,
        offlineMode: false
    },

    // Development Configuration
    DEBUG: false,
    LOG_LEVEL: 'info', // error, warn, info, debug
    MOCK_DATA: false,
    
    // Version Information
    VERSION: '1.0.0',
    BUILD_DATE: '2025-10-09',
    API_VERSION: 'v1'
};

// Environment-specific overrides
if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    CONFIG.DEBUG = true;
    CONFIG.LOG_LEVEL = 'debug';
    CONFIG.API_BASE_URL = 'http://localhost/Marine_RTTS/Web_Backend/public/api-test.php/api/v1';
    CONFIG.WEBSOCKET_URL = 'ws://localhost:8081/ws';
}

// Freeze configuration to prevent modifications
Object.freeze(CONFIG);

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CONFIG;
}
