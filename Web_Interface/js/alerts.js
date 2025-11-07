/**
 * Maritime Emergency Response System - Alerts Management Module
 * Handles alert-related functionality including displaying and managing alerts
 */

class AlertsManager {
    constructor() {
        this.alerts = [];
        this.currentFilter = 'all';
        this.lastNotificationCount = 0;
    }

    /**
     * Initialize alerts management
     */
    initialize() {
        console.log('Initializing alerts management...');
        this.loadAlerts();
        
        // Set up periodic refresh to sync with notification manager
        setInterval(() => {
            this.refreshFromNotificationManager();
        }, 2000); // Check every 2 seconds for updates
    }

    /**
     * Refresh alerts from notification manager
     */
    refreshFromNotificationManager() {
        if (window.notificationManager && window.notificationManager.isInitialized) {
            // Check if notifications have been updated
            const currentNotifications = window.notificationManager.notifications;
            if (currentNotifications && currentNotifications.length !== this.lastNotificationCount) {
                console.log('Notifications updated, refreshing alerts section');
                this.lastNotificationCount = currentNotifications.length;
                this.loadAlerts(); // Reload to show updated notifications
            }
        }
    }

    /**
     * Load alerts from API and notifications
     */
    async loadAlerts() {
        const container = document.getElementById('alertsContent');
        if (!container) {
            return;
        }

        container.innerHTML = `
            <div class="text-center py-5">
                <div class="spinner-border text-primary" role="status">
                    <span class="visually-hidden">Loading alerts...</span>
                </div>
            </div>
        `;

        try {
            // Load notifications from the notifications table
            let notifications = [];
            try {
                const notificationResponse = await fetch(`${CONFIG.API_BASE_URL}/dashboard/notifications`);
                const notificationData = await notificationResponse.json();
                if (notificationData.success) {
                    notifications = notificationData.data;
                }
            } catch (error) {
                console.error('Error loading notifications:', error);
            }

            // Load traditional alerts
            const response = await this.makeRequest('GET', '/alerts');
            const alerts = (response.success && Array.isArray(response.data)) ? response.data : [];

            // Convert notifications to alert format
            const notificationAlerts = notifications.map((notification, index) => ({
                alert_id: `N${index + 1000}`,
                type: 'notification',
                priority: 'high',
                status: 'active',
                message: notification.message,
                vessel1_name: 'System Alert',
                latitude: notification.latitude,
                longitude: notification.longitude,
                created_at: notification.timestamp,
                source: 'notifications'
            }));

            // Combine alerts and notifications
            const allAlerts = [...notificationAlerts, ...alerts];

            // Create comprehensive alerts management interface
            container.innerHTML = `
                <div class="row mb-4">
                    <div class="col-lg-8">
                        <div class="d-flex justify-content-between align-items-center">
                            <div class="input-group" style="max-width: 400px;">
                                <input type="text" class="form-control" id="alertSearchInput" placeholder="Search alerts...">
                                <button class="btn btn-outline-secondary" type="button" onclick="searchAlerts()">
                                    <i class="fas fa-search"></i>
                                </button>
                            </div>
                            <div class="btn-group">
                                <button class="btn btn-outline-primary active" onclick="filterAlerts('all')">All</button>
                                <button class="btn btn-outline-danger" onclick="filterAlerts('urgent')">Urgent</button>
                                <button class="btn btn-outline-warning" onclick="filterAlerts('high')">High</button>
                                <button class="btn btn-outline-info" onclick="filterAlerts('notifications')">Notifications</button>
                            </div>
                        </div>
                    </div>
                    <div class="col-lg-4 text-end">
                        <button class="btn btn-warning" onclick="showCreateAlertModal()">
                            <i class="fas fa-plus me-2"></i>Create Alert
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
                                        <h4 class="mb-0" id="urgentAlerts">${allAlerts.filter(a => a.priority === 'urgent').length}</h4>
                                        <small>Urgent</small>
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
                                        <h4 class="mb-0" id="highAlerts">${allAlerts.filter(a => a.priority === 'high').length}</h4>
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
                                        <h4 class="mb-0" id="activeAlerts">${allAlerts.filter(a => a.status === 'active').length}</h4>
                                        <small>Active</small>
                                    </div>
                                    <i class="fas fa-bell fa-2x opacity-75"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-3">
                        <div class="card bg-primary text-white">
                            <div class="card-body">
                                <div class="d-flex justify-content-between">
                                    <div>
                                        <h4 class="mb-0" id="notificationAlerts">${notificationAlerts.length}</h4>
                                        <small>Notifications</small>
                                    </div>
                                    <i class="fas fa-bell fa-2x opacity-75"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Alerts List -->
                <div class="card">
                    <div class="card-header">
                        <h5 class="card-title mb-0">
                            <i class="fas fa-bell me-2"></i>System Alerts & Notifications
                        </h5>
                    </div>
                    <div class="card-body p-0">
                        <div class="table-responsive">
                            <table class="table table-hover mb-0" id="alertsTable">
                                <thead class="table-light">
                                    <tr>
                                        <th>ID</th>
                                        <th>Type</th>
                                        <th>Priority</th>
                                        <th>Status</th>
                                        <th>Source</th>
                                        <th>Message</th>
                                        <th>Location</th>
                                        <th>Created</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody id="alertsTableBody">
                                    ${this.generateAlertsTableRows(allAlerts)}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            `;

            // Add sample alerts if no real alerts exist
            if (allAlerts.length === 0) {
                this.addSampleAlerts();
            }

            // Update notification manager if available
            if (window.notificationManager) {
                window.notificationManager.notifications = notifications;
                window.notificationManager.updateAlertsCounter();
            }

        } catch (error) {
            console.error('Failed to load alerts data:', error);
            container.innerHTML = `
                <div class="alert alert-danger d-flex align-items-center" role="alert">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    <div>
                        Unable to load alerts. ${error.message || ''}
                    </div>
                </div>
            `;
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

            const locationInfo = alert.latitude && alert.longitude ? 
                `${parseFloat(alert.latitude).toFixed(4)}, ${parseFloat(alert.longitude).toFixed(4)}` : 
                'N/A';

            const sourceInfo = alert.source === 'notifications' ? 
                '<span class="badge bg-primary">Notification</span>' : 
                '<span class="badge bg-secondary">Alert</span>';

            return `
                <tr onclick="viewAlertDetails('${alert.alert_id}')" style="cursor: pointer;">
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
                    <td>${sourceInfo}</td>
                    <td class="text-truncate" style="max-width: 300px;">${alert.message || 'No message'}</td>
                    <td>
                        ${alert.latitude && alert.longitude ? `
                            <span class="text-muted">${locationInfo}</span>
                            <button class="btn btn-outline-primary btn-sm ms-1" 
                                    onclick="event.stopPropagation(); showNotificationOnMap(${alert.latitude}, ${alert.longitude})" 
                                    title="Show on Map">
                                <i class="fas fa-map-marker-alt"></i>
                            </button>
                        ` : 'N/A'}
                    </td>
                    <td>${alert.created_at ? new Date(alert.created_at).toLocaleString() : 'N/A'}</td>
                    <td>
                        <div class="btn-group btn-group-sm">
                            <button class="btn btn-outline-primary" onclick="event.stopPropagation(); viewAlertDetails('${alert.alert_id}')" title="View Details">
                                <i class="fas fa-eye"></i>
                            </button>
                            ${alert.status === 'active' ? 
                                `<button class="btn btn-outline-warning" onclick="event.stopPropagation(); acknowledgeAlert('${alert.alert_id}')" title="Acknowledge">
                                    <i class="fas fa-check"></i>
                                </button>` : ''
                            }
                            ${alert.status !== 'resolved' ? 
                                `<button class="btn btn-outline-success" onclick="event.stopPropagation(); resolveAlert('${alert.alert_id}')" title="Resolve">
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
}

// Global functions for alert actions
window.showNotificationOnMap = function(latitude, longitude) {
    if (window.notificationManager) {
        window.notificationManager.showOnMap(latitude, longitude);
    }
    
    // Switch to dashboard view to show map
    if (window.mersApp) {
        window.mersApp.showSection('dashboard');
    }
};

window.viewAlertDetails = function(alertId) {
    console.log('Viewing alert details for:', alertId);
    // Could implement detailed alert view modal
};

window.acknowledgeAlert = function(alertId) {
    console.log('Acknowledging alert:', alertId);
    // Could implement alert acknowledgment
};

window.resolveAlert = function(alertId) {
    console.log('Resolving alert:', alertId);
    // Could implement alert resolution
};

window.filterAlerts = function(filter) {
    console.log('Filtering alerts by:', filter);
    // Could implement alert filtering
};

window.searchAlerts = function() {
    const searchTerm = document.getElementById('alertSearchInput')?.value;
    console.log('Searching alerts for:', searchTerm);
    // Could implement alert search
};

window.showCreateAlertModal = function() {
    console.log('Showing create alert modal');
    // Could implement create alert functionality
};

// Initialize alerts manager when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('Creating AlertsManager...');
    window.alertsManager = new AlertsManager();
});
