/**
 * Maritime Emergency Response System - Dashboard Module
 * Handles dashboard-specific functionality and data visualization
 */

class DashboardManager {
    constructor() {
        this.refreshInterval = null;
        this.charts = {};
        this.isInitialized = false;
        this.lastUpdateTime = null;
    }

    /**
     * Initialize dashboard
     */
    async initialize() {
        try {
            console.log('Initializing dashboard...');
            
            // Load initial data
            await this.loadDashboardData();
            
            // Initialize charts if needed
            this.initializeCharts();
            
            // Setup auto-refresh
            this.startAutoRefresh();
            
            this.isInitialized = true;
            console.log('Dashboard initialized successfully');

        } catch (error) {
            console.error('Failed to initialize dashboard:', error);
            throw error;
        }
    }

    /**
     * Load dashboard data from API
     */
    async loadDashboardData() {
        try {
            // Show loading indicators
            this.showLoadingState();

            // Load statistics
            const statsResponse = await API.getDashboardStats();
            if (statsResponse.success) {
                this.updateStatistics(statsResponse.data);
            }

            // Load map data
            const mapResponse = await API.getMapData();
            if (mapResponse.success) {
                this.updateMapData(mapResponse.data);
            }

            // Load recent activities
            const activitiesResponse = await API.getRecentIncidents(10);
            if (activitiesResponse.success) {
                this.updateActivityFeed(activitiesResponse.data);
            }

            this.lastUpdateTime = new Date();
            this.hideLoadingState();

        } catch (error) {
            console.error('Failed to load dashboard data:', error);
            this.showErrorState('Failed to load dashboard data');
        }
    }

    /**
     * Update dashboard statistics
     */
    updateStatistics(stats) {
        try {
            // Update main counters
            this.updateCounter('activeVesselsCount', stats.active_vessels, stats.vessels_change);
            this.updateCounter('activeIncidentsCount', stats.active_incidents, stats.incidents_change);
            this.updateCounter('activeAlertsCount', stats.active_alerts, stats.alerts_change);

            // Update system status
            this.updateSystemStatus(stats.system_status, stats.system_health);

            // Update response statistics
            this.updateResponseStats(stats);

            // Update trend indicators
            this.updateTrendIndicators(stats);

        } catch (error) {
            console.error('Error updating statistics:', error);
        }
    }

    /**
     * Update a counter with animation
     */
    updateCounter(elementId, newValue, change = null) {
        const element = document.getElementById(elementId);
        if (!element) return;

        const currentValue = parseInt(element.textContent) || 0;
        
        if (currentValue !== newValue) {
            this.animateCounter(element, currentValue, newValue);
        }

        // Update change indicator if provided
        if (change !== null && change !== undefined) {
            this.updateChangeIndicator(elementId, change);
        }
    }

    /**
     * Animate counter from old value to new value
     */
    animateCounter(element, fromValue, toValue) {
        const duration = 1000; // 1 second
        const steps = 20;
        const stepValue = (toValue - fromValue) / steps;
        const stepDuration = duration / steps;

        let currentStep = 0;

        const timer = setInterval(() => {
            currentStep++;
            const currentValue = Math.round(fromValue + (stepValue * currentStep));
            element.textContent = currentValue;

            if (currentStep >= steps) {
                clearInterval(timer);
                element.textContent = toValue;
            }
        }, stepDuration);
    }

    /**
     * Update change indicator
     */
    updateChangeIndicator(counterId, change) {
        const changeElementId = counterId.replace('Count', 'Change');
        const changeElement = document.getElementById(changeElementId);
        
        if (changeElement) {
            const icon = changeElement.querySelector('i');
            
            if (change > 0) {
                changeElement.className = 'text-success';
                if (icon) icon.className = 'fas fa-arrow-up me-1';
                changeElement.innerHTML = `<i class="fas fa-arrow-up me-1"></i>+${change} from last hour`;
            } else if (change < 0) {
                changeElement.className = 'text-danger';
                if (icon) icon.className = 'fas fa-arrow-down me-1';
                changeElement.innerHTML = `<i class="fas fa-arrow-down me-1"></i>${change} from last hour`;
            } else {
                changeElement.className = 'text-muted';
                if (icon) icon.className = 'fas fa-minus me-1';
                changeElement.innerHTML = `<i class="fas fa-minus me-1"></i>No change`;
            }
        }
    }

    /**
     * Update system status
     */
    updateSystemStatus(status, health = null) {
        const statusElement = document.getElementById('systemStatus');
        const uptimeElement = document.getElementById('systemUptime');
        
        if (statusElement) {
            statusElement.textContent = status || 'UNKNOWN';
            
            // Update status color
            statusElement.className = 'mb-0';
            switch (status) {
                case 'OPERATIONAL':
                    statusElement.classList.add('text-success');
                    break;
                case 'DEGRADED':
                    statusElement.classList.add('text-warning');
                    break;
                case 'DOWN':
                    statusElement.classList.add('text-danger');
                    break;
                default:
                    statusElement.classList.add('text-muted');
            }
        }

        if (uptimeElement && health) {
            uptimeElement.textContent = health.uptime || 'Unknown';
        }
    }

    /**
     * Update response statistics
     */
    updateResponseStats(stats) {
        const avgResponseElement = document.getElementById('avgResponseTime');
        const incidentsTodayElement = document.getElementById('incidentsToday');
        const alertsSentElement = document.getElementById('alertsSent');

        if (avgResponseElement) {
            avgResponseElement.textContent = this.formatResponseTime(stats.avg_response_time);
        }

        if (incidentsTodayElement) {
            incidentsTodayElement.textContent = stats.incidents_today || '0';
        }

        if (alertsSentElement) {
            alertsSentElement.textContent = stats.alerts_sent_today || '0';
        }
    }

    /**
     * Format response time for display
     */
    formatResponseTime(seconds) {
        if (!seconds || seconds === 0) return '--';
        
        if (seconds < 60) {
            return `${Math.round(seconds)}s`;
        } else if (seconds < 3600) {
            return `${Math.round(seconds / 60)}m`;
        } else {
            return `${Math.round(seconds / 3600)}h`;
        }
    }

    /**
     * Update trend indicators
     */
    updateTrendIndicators(stats) {
        // Update various status messages
        const incidentsStatusElement = document.getElementById('incidentsStatus');
        const alertsStatusElement = document.getElementById('alertsStatus');

        if (incidentsStatusElement) {
            if (stats.active_incidents > 0) {
                incidentsStatusElement.textContent = `${stats.active_incidents} active incidents`;
                incidentsStatusElement.className = 'text-warning';
            } else {
                incidentsStatusElement.textContent = 'No active incidents';
                incidentsStatusElement.className = 'text-success';
            }
        }

        if (alertsStatusElement) {
            if (stats.active_alerts > 0) {
                alertsStatusElement.textContent = `${stats.active_alerts} active alerts`;
                alertsStatusElement.className = 'text-warning';
            } else {
                alertsStatusElement.textContent = 'No active alerts';
                alertsStatusElement.className = 'text-success';
            }
        }
    }

    /**
     * Update map data
     */
    updateMapData(mapData) {
        if (window.mersApp && window.mersApp.map) {
            window.mersApp.updateMapData(mapData);
        }
    }

    /**
     * Update activity feed
     */
    updateActivityFeed(activities) {
        const feedElement = document.getElementById('activityFeed');
        if (!feedElement) return;

        // Clear existing activities
        feedElement.innerHTML = '';

        if (!activities || activities.length === 0) {
            feedElement.innerHTML = `
                <div class="text-center py-4 text-muted">
                    <i class="fas fa-info-circle mb-2"></i>
                    <p>No recent activities</p>
                </div>
            `;
            return;
        }

        // Add activities
        activities.forEach(activity => {
            const activityElement = this.createActivityElement(activity);
            feedElement.appendChild(activityElement);
        });
    }

    /**
     * Create activity element
     */
    createActivityElement(activity) {
        const element = document.createElement('div');
        element.className = 'activity-item d-flex align-items-start';
        element.style.cursor = 'pointer';

        const iconClass = this.getActivityIconClass(activity);
        const timeAgo = this.getTimeAgo(new Date(activity.reported_at || activity.created_at));
        const severity = activity.severity || 'medium';
        const status = activity.status || 'reported';

        element.innerHTML = `
            <div class="activity-icon ${iconClass}">
                <i class="fas ${this.getActivityIcon(activity.incident_type || activity.type)}"></i>
            </div>
            <div class="flex-grow-1">
                <div class="d-flex justify-content-between align-items-start mb-1">
                    <h6 class="mb-0">${activity.incident_number || activity.title || 'Unknown'}</h6>
                    <span class="activity-time">${timeAgo}</span>
                </div>
                <p class="mb-2 text-muted small">${this.truncateText(activity.description, 100)}</p>
                <div class="d-flex gap-1">
                    <span class="badge severity-${severity}">${severity.toUpperCase()}</span>
                    ${status ? `<span class="badge status-${status}">${status.toUpperCase()}</span>` : ''}
                </div>
            </div>
        `;

        // Add click handler
        element.addEventListener('click', () => {
            this.onActivityClick(activity);
        });

        // Add hover effect
        element.addEventListener('mouseenter', () => {
            element.style.backgroundColor = 'rgba(0, 123, 255, 0.05)';
        });

        element.addEventListener('mouseleave', () => {
            element.style.backgroundColor = '';
        });

        return element;
    }

    /**
     * Get activity icon class based on severity
     */
    getActivityIconClass(activity) {
        const severity = activity.severity || 'medium';
        
        switch (severity) {
            case 'critical':
                return 'emergency';
            case 'high':
                return 'warning';
            case 'medium':
                return 'info';
            case 'low':
                return 'success';
            default:
                return 'info';
        }
    }

    /**
     * Get activity icon
     */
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
            emergency: 'fa-exclamation-triangle',
            warning: 'fa-exclamation-circle',
            information: 'fa-info-circle',
            other: 'fa-exclamation-triangle'
        };
        return icons[type] || 'fa-exclamation-triangle';
    }

    /**
     * Get time ago string
     */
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

    /**
     * Truncate text to specified length
     */
    truncateText(text, maxLength) {
        if (!text) return '';
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    }

    /**
     * Handle activity click
     */
    onActivityClick(activity) {
        if (activity.incident_id) {
            this.showIncidentDetails(activity.incident_id);
        } else if (activity.alert_id) {
            this.showAlertDetails(activity.alert_id);
        }
    }

    /**
     * Show incident details
     */
    showIncidentDetails(incidentId) {
        // TODO: Implement incident details modal
        console.log('Show incident details:', incidentId);
        
        // For now, navigate to incidents section
        if (window.mersApp) {
            window.mersApp.navigateToSection('incidents');
        }
    }

    /**
     * Show alert details
     */
    showAlertDetails(alertId) {
        // TODO: Implement alert details modal
        console.log('Show alert details:', alertId);
        
        // For now, navigate to alerts section
        if (window.mersApp) {
            window.mersApp.navigateToSection('alerts');
        }
    }

    /**
     * Initialize charts (placeholder for future chart implementation)
     */
    initializeCharts() {
        // TODO: Initialize charts using Chart.js or similar library
        console.log('Charts initialization placeholder');
    }

    /**
     * Start auto-refresh
     */
    startAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
        }

        this.refreshInterval = setInterval(() => {
            this.loadDashboardData();
        }, CONFIG.REFRESH_INTERVALS.dashboard);
    }

    /**
     * Stop auto-refresh
     */
    stopAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
    }

    /**
     * Show loading state
     */
    showLoadingState() {
        // Add loading indicators to counters
        const counters = ['activeVesselsCount', 'activeIncidentsCount', 'activeAlertsCount'];
        counters.forEach(counterId => {
            const element = document.getElementById(counterId);
            if (element) {
                element.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
            }
        });
    }

    /**
     * Hide loading state
     */
    hideLoadingState() {
        // Loading state will be hidden when counters are updated
    }

    /**
     * Show error state
     */
    showErrorState(message) {
        const counters = ['activeVesselsCount', 'activeIncidentsCount', 'activeAlertsCount'];
        counters.forEach(counterId => {
            const element = document.getElementById(counterId);
            if (element) {
                element.innerHTML = '<i class="fas fa-exclamation-triangle text-danger"></i>';
            }
        });

        // Show error message
        if (window.mersApp) {
            window.mersApp.showError(message);
        }
    }

    /**
     * Handle real-time updates
     */
    handleRealtimeUpdate(type, data) {
        switch (type) {
            case 'vessel-position':
                this.handleVesselUpdate(data);
                break;
            case 'new-incident':
                this.handleNewIncident(data);
                break;
            case 'new-alert':
                this.handleNewAlert(data);
                break;
            case 'incident-update':
                this.handleIncidentUpdate(data);
                break;
            default:
                console.log('Unhandled realtime update:', type, data);
        }
    }

    /**
     * Handle vessel position update
     */
    handleVesselUpdate(data) {
        // Update map if visible
        if (window.mersApp && window.mersApp.map) {
            window.mersApp.map.updateVesselPosition(data);
        }
    }

    /**
     * Handle new incident
     */
    handleNewIncident(data) {
        // Update incident counter
        const currentCount = parseInt(document.getElementById('activeIncidentsCount').textContent) || 0;
        this.updateCounter('activeIncidentsCount', currentCount + 1);

        // Add to activity feed
        this.prependActivityItem(data);

        // Show notification
        if (window.mersApp) {
            window.mersApp.showNotification(
                'New Emergency Incident',
                `${data.incident_type}: ${data.description}`,
                'danger'
            );
        }
    }

    /**
     * Handle new alert
     */
    handleNewAlert(data) {
        // Update alert counter
        const currentCount = parseInt(document.getElementById('activeAlertsCount').textContent) || 0;
        this.updateCounter('activeAlertsCount', currentCount + 1);

        // Show notification
        if (window.mersApp) {
            window.mersApp.showNotification(
                'New Alert',
                data.message,
                'warning'
            );
        }
    }

    /**
     * Handle incident update
     */
    handleIncidentUpdate(data) {
        // Refresh activity feed
        this.loadDashboardData();
    }

    /**
     * Prepend activity item to feed
     */
    prependActivityItem(activity) {
        const feedElement = document.getElementById('activityFeed');
        if (feedElement) {
            const activityElement = this.createActivityElement(activity);
            feedElement.insertBefore(activityElement, feedElement.firstChild);

            // Remove last item if more than 10
            const items = feedElement.querySelectorAll('.activity-item');
            if (items.length > 10) {
                items[items.length - 1].remove();
            }

            // Highlight new item
            activityElement.classList.add('slide-up');
            setTimeout(() => {
                activityElement.classList.remove('slide-up');
            }, 500);
        }
    }

    /**
     * Refresh dashboard data manually
     */
    refresh() {
        return this.loadDashboardData();
    }

    /**
     * Destroy dashboard
     */
    destroy() {
        this.stopAutoRefresh();
        this.isInitialized = false;
    }
}

// Global dashboard manager instance
let dashboardManager = null;

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    // Dashboard will be initialized by the main app
});
