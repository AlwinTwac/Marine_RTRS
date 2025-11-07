/**
 * Notification Manager
 * Handles real-time notifications, popup alerts, and notification display
 */

class NotificationManager {
    constructor() {
        this.notifications = [];
        this.lastCheckTime = null;
        this.checkInterval = null;
        this.popupQueue = [];
        this.isProcessingQueue = false;
        this.maxPopupsVisible = 3;
        this.currentPopups = 0;
        this.processedNotifications = new Set(); // Track processed notifications to prevent duplicates
        this.isInitialized = false;
    }

    /**
     * Initialize notification system
     */
    init() {
        console.log('Initializing notification system...');
        
        // Create notification container if it doesn't exist
        this.createNotificationContainer();
        
        // Load initial notifications (without showing popups)
        this.loadInitialNotifications();
        
        // Start checking for new notifications after initial load
        setTimeout(() => {
            this.startRealTimeChecking();
            this.isInitialized = true;
        }, 2000); // Wait 2 seconds before starting real-time checks
        
        console.log('Notification system initialized');
    }

    /**
     * Create notification popup container
     */
    createNotificationContainer() {
        if (!document.getElementById('notificationContainer')) {
            const container = document.createElement('div');
            container.id = 'notificationContainer';
            container.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 9999;
                max-width: 400px;
                pointer-events: none;
            `;
            document.body.appendChild(container);
        }
    }

    /**
     * Load initial notifications without showing popups
     */
    async loadInitialNotifications() {
        try {
            const response = await fetch(`${CONFIG.API_BASE_URL}/dashboard/notifications`);
            const data = await response.json();
            
            if (data.success) {
                this.notifications = data.data;
                
                // Mark all existing notifications as processed to prevent popup flooding
                data.data.forEach(notification => {
                    const notificationId = this.getNotificationId(notification);
                    this.processedNotifications.add(notificationId);
                });
                
                // Set last check time to now
                this.lastCheckTime = new Date().toISOString();
                
                console.log(`Loaded ${this.notifications.length} existing notifications (no popups)`);
                
                // Update UI without popups
                this.updateAlertsSection();
                this.updateAlertsCounter();
            }
        } catch (error) {
            console.error('Error loading initial notifications:', error);
        }
    }

    /**
     * Generate unique ID for notification to track duplicates
     */
    getNotificationId(notification) {
        return `${notification.message}_${notification.timestamp}_${notification.latitude}_${notification.longitude}`;
    }

    /**
     * Start real-time checking for new notifications
     */
    startRealTimeChecking() {
        // Check every 5 seconds for new notifications
        this.checkInterval = setInterval(() => {
            this.checkForNewNotifications();
        }, 5000);
        
        console.log('Real-time notification checking started');
    }

    /**
     * Stop real-time checking
     */
    stopRealTimeChecking() {
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
            this.checkInterval = null;
        }
    }

    /**
     * Check for new notifications since last check
     */
    async checkForNewNotifications() {
        try {
            const params = new URLSearchParams();
            if (this.lastCheckTime) {
                params.append('since', this.lastCheckTime);
            }
            
            const response = await fetch(`${CONFIG.API_BASE_URL}/dashboard/notifications?${params}`);
            const data = await response.json();
            
            if (data.success && data.data.length > 0) {
                console.log(`Found ${data.data.length} potential new notifications`);
                
                let actualNewNotifications = 0;
                
                // Process new notifications
                data.data.forEach(notification => {
                    const notificationId = this.getNotificationId(notification);
                    
                    // Only process if we haven't seen this notification before
                    if (!this.processedNotifications.has(notificationId)) {
                        this.addNotification(notification);
                        this.processedNotifications.add(notificationId);
                        actualNewNotifications++;
                    }
                });
                
                if (actualNewNotifications > 0) {
                    console.log(`Processed ${actualNewNotifications} truly new notifications`);
                    
                    // Update last check time
                    this.lastCheckTime = new Date().toISOString();
                    
                    // Update alerts section and counter
                    this.updateAlertsSection();
                    this.updateAlertsCounter();
                } else {
                    console.log('No new notifications (all were already processed)');
                }
            }
        } catch (error) {
            console.error('Error checking for new notifications:', error);
        }
    }

    /**
     * Load all notifications
     */
    async loadNotifications() {
        try {
            const response = await fetch(`${CONFIG.API_BASE_URL}/dashboard/notifications`);
            const data = await response.json();
            
            if (data.success) {
                this.notifications = data.data;
                this.lastCheckTime = new Date().toISOString();
                
                console.log(`Loaded ${this.notifications.length} notifications`);
                
                // Update UI
                this.updateAlertsSection();
                this.updateAlertsCounter();
            }
        } catch (error) {
            console.error('Error loading notifications:', error);
        }
    }

    /**
     * Add a new notification and show popup
     */
    addNotification(notification) {
        // Add to notifications array
        this.notifications.unshift(notification);
        
        // Show popup alert
        this.showPopupAlert(notification);
        
        // Play notification sound (optional)
        this.playNotificationSound();
        
        // Send SMS for urgent/important notifications
        this.sendSMS(notification);
        
        // Trigger alerts section refresh if alerts manager exists
        if (window.alertsManager) {
            setTimeout(() => {
                window.alertsManager.refreshFromNotificationManager();
            }, 500); // Small delay to ensure notification is processed
        }
    }

    /**
     * Send SMS notification via Twilio
     */
    async sendSMS(notification) {
        try {
            console.log('[NotificationManager] Sending SMS for notification:', notification.message);
            
            const response = await fetch('http://localhost/Marine_RTTS/Web_Backend/public/send-sms.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({
                    message: notification.message,
                    latitude: notification.latitude,
                    longitude: notification.longitude,
                    timestamp: notification.timestamp,
                    priority: 'urgent'
                })
            });

            const result = await response.json();
            
            if (result.success) {
                console.log('[NotificationManager] SMS sent successfully:', result.data);
            } else {
                console.warn('[NotificationManager] SMS sending failed:', result.message);
            }
        } catch (error) {
            console.error('[NotificationManager] Error sending SMS:', error);
        }
    }

    /**
     * Show popup alert for notification
     */
    showPopupAlert(notification) {
        if (this.currentPopups >= this.maxPopupsVisible) {
            // Queue the notification if too many popups are visible
            this.popupQueue.push(notification);
            return;
        }

        const popup = this.createPopupElement(notification);
        const container = document.getElementById('notificationContainer');
        
        if (container) {
            container.appendChild(popup);
            this.currentPopups++;
            
            // Animate in
            setTimeout(() => {
                popup.style.transform = 'translateX(0)';
                popup.style.opacity = '1';
            }, 100);
            
            // Auto-dismiss after 8 seconds
            setTimeout(() => {
                this.dismissPopup(popup);
            }, 8000);
        }
    }

    /**
     * Create popup element
     */
    createPopupElement(notification) {
        const popup = document.createElement('div');
        popup.className = 'notification-popup';
        popup.style.cssText = `
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 16px;
            margin-bottom: 10px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            transform: translateX(100%);
            opacity: 0;
            transition: all 0.3s ease;
            pointer-events: auto;
            cursor: pointer;
            position: relative;
            overflow: hidden;
        `;

        const timestamp = new Date(notification.timestamp).toLocaleString();
        const hasLocation = notification.latitude && notification.longitude;

        popup.innerHTML = `
            <div style="display: flex; justify-content: between; align-items: flex-start; margin-bottom: 8px;">
                <div style="flex: 1;">
                    <div style="font-weight: bold; font-size: 14px; margin-bottom: 4px;">
                        <i class="fas fa-bell" style="margin-right: 8px;"></i>
                        New Alert
                    </div>
                    <div style="font-size: 13px; opacity: 0.9;">
                        ${timestamp}
                    </div>
                </div>
                <button onclick="this.parentElement.parentElement.parentElement.remove(); window.notificationManager.currentPopups--; window.notificationManager.processQueue();" 
                        style="background: rgba(255,255,255,0.2); border: none; color: white; width: 24px; height: 24px; border-radius: 50%; cursor: pointer; font-size: 12px;">
                    ×
                </button>
            </div>
            <div style="font-size: 14px; line-height: 1.4; margin-bottom: 8px;">
                ${notification.message}
            </div>
            ${hasLocation ? `
                <div style="font-size: 12px; opacity: 0.8; display: flex; align-items: center;">
                    <i class="fas fa-map-marker-alt" style="margin-right: 6px;"></i>
                    ${parseFloat(notification.latitude).toFixed(4)}, ${parseFloat(notification.longitude).toFixed(4)}
                    <button onclick="window.notificationManager.showOnMap(${notification.latitude}, ${notification.longitude})" 
                            style="background: rgba(255,255,255,0.2); border: none; color: white; padding: 2px 8px; border-radius: 12px; margin-left: 8px; font-size: 11px; cursor: pointer;">
                        Show on Map
                    </button>
                </div>
            ` : ''}
            <div style="position: absolute; bottom: 0; left: 0; height: 3px; background: rgba(255,255,255,0.3); width: 100%; animation: countdown 8s linear;"></div>
        `;

        // Add click handler to dismiss
        popup.addEventListener('click', (e) => {
            if (e.target.tagName !== 'BUTTON') {
                this.dismissPopup(popup);
            }
        });

        return popup;
    }

    /**
     * Dismiss popup
     */
    dismissPopup(popup) {
        popup.style.transform = 'translateX(100%)';
        popup.style.opacity = '0';
        
        setTimeout(() => {
            if (popup.parentNode) {
                popup.parentNode.removeChild(popup);
            }
            this.currentPopups--;
            this.processQueue();
        }, 300);
    }

    /**
     * Process popup queue
     */
    processQueue() {
        if (this.popupQueue.length > 0 && this.currentPopups < this.maxPopupsVisible) {
            const notification = this.popupQueue.shift();
            this.showPopupAlert(notification);
        }
    }

    /**
     * Show notification location on map
     */
    showOnMap(latitude, longitude) {
        if (window.mapManager && window.mapManager.map) {
            // Center map on notification location
            window.mapManager.map.setView([latitude, longitude], 15, {
                animate: true,
                duration: 1.5
            });
            
            // Add temporary marker
            const marker = L.marker([latitude, longitude], {
                icon: L.divIcon({
                    html: `<div style="background: #ff4757; color: white; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; font-size: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">!</div>`,
                    iconSize: [20, 20],
                    iconAnchor: [10, 10]
                })
            }).addTo(window.mapManager.map);
            
            // Remove marker after 10 seconds
            setTimeout(() => {
                window.mapManager.map.removeLayer(marker);
            }, 10000);
            
            console.log(`Showing notification location: ${latitude}, ${longitude}`);
        }
    }

    /**
     * Update alerts section with notifications
     */
    updateAlertsSection() {
        const alertsContainer = document.getElementById('alertsContainer');
        if (!alertsContainer) return;

        if (this.notifications.length === 0) {
            alertsContainer.innerHTML = `
                <div class="text-center text-muted py-4">
                    <i class="fas fa-bell-slash fa-2x mb-3"></i>
                    <p>No alerts available</p>
                </div>
            `;
            return;
        }

        let html = '';
        this.notifications.slice(0, 20).forEach(notification => {
            const timestamp = new Date(notification.timestamp).toLocaleString();
            const hasLocation = notification.latitude && notification.longitude;
            
            html += `
                <div class="alert-item border-bottom py-3">
                    <div class="d-flex justify-content-between align-items-start">
                        <div class="flex-grow-1">
                            <div class="d-flex align-items-center mb-2">
                                <i class="fas fa-exclamation-triangle text-warning me-2"></i>
                                <strong class="text-dark">Alert Notification</strong>
                                <span class="badge bg-primary ms-2">New</span>
                            </div>
                            <p class="mb-2 text-dark">${notification.message}</p>
                            <div class="d-flex align-items-center text-muted small">
                                <i class="fas fa-clock me-1"></i>
                                <span class="me-3">${timestamp}</span>
                                ${hasLocation ? `
                                    <i class="fas fa-map-marker-alt me-1"></i>
                                    <span class="me-3">${parseFloat(notification.latitude).toFixed(4)}, ${parseFloat(notification.longitude).toFixed(4)}</span>
                                    <button class="btn btn-outline-primary btn-sm" onclick="window.notificationManager.showOnMap(${notification.latitude}, ${notification.longitude})">
                                        <i class="fas fa-map me-1"></i>Show on Map
                                    </button>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });

        alertsContainer.innerHTML = html;
    }

    /**
     * Update alerts counter in dashboard
     */
    updateAlertsCounter() {
        // Update main dashboard counter
        const alertsCountElement = document.querySelector('[data-stat="active_alerts"] .stat-number');
        if (alertsCountElement) {
            alertsCountElement.textContent = this.notifications.length;
        }

        // Update alerts status
        const alertsStatusElement = document.querySelector('[data-stat="active_alerts"] .stat-label');
        if (alertsStatusElement) {
            alertsStatusElement.textContent = this.notifications.length > 0 ? 
                `${this.notifications.length} Active Alerts` : 'No Active Alerts';
        }

        // Update alerts tab badge
        const alertsTabBadge = document.querySelector('[data-section="alerts"] .badge');
        if (alertsTabBadge) {
            alertsTabBadge.textContent = this.notifications.length;
            alertsTabBadge.style.display = this.notifications.length > 0 ? 'inline' : 'none';
        }
    }

    /**
     * Play notification sound
     */
    playNotificationSound() {
        try {
            // Create audio context for notification sound
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
            oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
            
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.2);
        } catch (error) {
            console.log('Could not play notification sound:', error);
        }
    }

    /**
     * Get notifications count
     */
    getNotificationsCount() {
        return this.notifications.length;
    }

    /**
     * Clear all notifications
     */
    clearAllNotifications() {
        this.notifications = [];
        this.updateAlertsSection();
        this.updateAlertsCounter();
    }
}

// Add CSS for animations
const style = document.createElement('style');
style.textContent = `
    @keyframes countdown {
        from { width: 100%; }
        to { width: 0%; }
    }
    
    .notification-popup:hover {
        transform: translateX(-5px) !important;
        box-shadow: 0 6px 16px rgba(0,0,0,0.4) !important;
    }
    
    .alert-item:hover {
        background-color: #f8f9fa;
    }
`;
document.head.appendChild(style);

// Initialize global notification manager
window.notificationManager = new NotificationManager();
