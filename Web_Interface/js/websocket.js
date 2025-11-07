/**
 * Maritime Emergency Response System - WebSocket Manager
 * Handles real-time communication with the server
 */

class WebSocketManager {
    constructor() {
        this.ws = null;
        this.url = CONFIG.WEBSOCKET_URL;
        this.reconnectInterval = CONFIG.WEBSOCKET_RECONNECT_INTERVAL;
        this.maxReconnectAttempts = CONFIG.WEBSOCKET_MAX_RECONNECT_ATTEMPTS;
        this.reconnectAttempts = 0;
        this.isConnected = false;
        this.isReconnecting = false;
        this.eventListeners = new Map();
        this.messageQueue = [];
        this.heartbeatInterval = null;
        this.reconnectTimer = null;
    }

    /**
     * Connect to WebSocket server
     */
    connect() {
        try {
            if (this.ws && (this.ws.readyState === WebSocket.CONNECTING || this.ws.readyState === WebSocket.OPEN)) {
                console.log('WebSocket already connected or connecting');
                return;
            }

            console.log('Connecting to WebSocket server:', this.url);
            this.ws = new WebSocket(this.url);

            this.ws.onopen = (event) => {
                this.onOpen(event);
            };

            this.ws.onmessage = (event) => {
                this.onMessage(event);
            };

            this.ws.onclose = (event) => {
                this.onClose(event);
            };

            this.ws.onerror = (event) => {
                this.onError(event);
            };

        } catch (error) {
            console.error('Failed to create WebSocket connection:', error);
            this.scheduleReconnect();
        }
    }

    /**
     * Disconnect from WebSocket server
     */
    disconnect() {
        console.log('Disconnecting from WebSocket server');
        
        this.isReconnecting = false;
        
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }

        if (this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
            this.heartbeatInterval = null;
        }

        if (this.ws) {
            this.ws.close(1000, 'Client disconnect');
            this.ws = null;
        }

        this.isConnected = false;
        this.reconnectAttempts = 0;
        this.emit('connection-status', 'disconnected');
    }

    /**
     * Handle WebSocket open event
     */
    onOpen(event) {
        console.log('WebSocket connected successfully');
        
        this.isConnected = true;
        this.isReconnecting = false;
        this.reconnectAttempts = 0;
        
        // Send authentication token if available
        this.authenticate();
        
        // Start heartbeat
        this.startHeartbeat();
        
        // Send queued messages
        this.sendQueuedMessages();
        
        this.emit('connection-status', 'connected');
        this.emit('connected', event);
    }

    /**
     * Handle WebSocket message event
     */
    onMessage(event) {
        try {
            const data = JSON.parse(event.data);
            console.log('WebSocket message received:', data);

            // Handle different message types
            switch (data.type) {
                case 'vessel-position':
                    this.emit('vessel-position', data.payload);
                    break;
                case 'new-incident':
                    this.emit('new-incident', data.payload);
                    break;
                case 'incident-update':
                    this.emit('incident-update', data.payload);
                    break;
                case 'new-alert':
                    this.emit('new-alert', data.payload);
                    break;
                case 'alert-update':
                    this.emit('alert-update', data.payload);
                    break;
                case 'new-message':
                    this.emit('new-message', data.payload);
                    break;
                case 'system-notification':
                    this.emit('system-notification', data.payload);
                    break;
                case 'heartbeat':
                    this.handleHeartbeat(data.payload);
                    break;
                case 'auth-response':
                    this.handleAuthResponse(data.payload);
                    break;
                case 'error':
                    this.handleError(data.payload);
                    break;
                default:
                    console.warn('Unknown message type:', data.type);
                    this.emit('unknown-message', data);
            }

        } catch (error) {
            console.error('Error parsing WebSocket message:', error);
        }
    }

    /**
     * Handle WebSocket close event
     */
    onClose(event) {
        console.log('WebSocket connection closed:', event.code, event.reason);
        
        this.isConnected = false;
        
        if (this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
            this.heartbeatInterval = null;
        }

        this.emit('connection-status', 'disconnected');
        this.emit('disconnected', event);

        // Attempt to reconnect if not intentionally closed
        if (event.code !== 1000 && !this.isReconnecting) {
            this.scheduleReconnect();
        }
    }

    /**
     * Handle WebSocket error event
     */
    onError(event) {
        console.error('WebSocket error:', event);
        this.emit('error', event);
    }

    /**
     * Send message to server
     */
    send(type, payload = {}) {
        const message = {
            type: type,
            payload: payload,
            timestamp: new Date().toISOString()
        };

        if (this.isConnected && this.ws.readyState === WebSocket.OPEN) {
            try {
                this.ws.send(JSON.stringify(message));
                console.log('WebSocket message sent:', message);
            } catch (error) {
                console.error('Error sending WebSocket message:', error);
                this.queueMessage(message);
            }
        } else {
            console.log('WebSocket not connected, queuing message:', message);
            this.queueMessage(message);
        }
    }

    /**
     * Queue message for later sending
     */
    queueMessage(message) {
        this.messageQueue.push(message);
        
        // Limit queue size to prevent memory issues
        if (this.messageQueue.length > 100) {
            this.messageQueue.shift();
        }
    }

    /**
     * Send all queued messages
     */
    sendQueuedMessages() {
        while (this.messageQueue.length > 0 && this.isConnected) {
            const message = this.messageQueue.shift();
            try {
                this.ws.send(JSON.stringify(message));
                console.log('Queued message sent:', message);
            } catch (error) {
                console.error('Error sending queued message:', error);
                // Put message back at front of queue
                this.messageQueue.unshift(message);
                break;
            }
        }
    }

    /**
     * Authenticate with server
     */
    authenticate() {
        const token = localStorage.getItem('mers_token');
        if (token) {
            this.send('authenticate', { token: token });
        }
    }

    /**
     * Handle authentication response
     */
    handleAuthResponse(payload) {
        if (payload.success) {
            console.log('WebSocket authentication successful');
            this.emit('authenticated', payload);
        } else {
            console.error('WebSocket authentication failed:', payload.error);
            this.emit('auth-failed', payload);
        }
    }

    /**
     * Start heartbeat to keep connection alive
     */
    startHeartbeat() {
        this.heartbeatInterval = setInterval(() => {
            if (this.isConnected) {
                this.send('heartbeat', { timestamp: Date.now() });
            }
        }, 30000); // Send heartbeat every 30 seconds
    }

    /**
     * Handle heartbeat response
     */
    handleHeartbeat(payload) {
        // Calculate round-trip time
        const rtt = Date.now() - payload.timestamp;
        console.debug('WebSocket heartbeat RTT:', rtt + 'ms');
        this.emit('heartbeat', { rtt: rtt });
    }

    /**
     * Handle server error messages
     */
    handleError(payload) {
        console.error('Server error:', payload);
        this.emit('server-error', payload);
    }

    /**
     * Schedule reconnection attempt
     */
    scheduleReconnect() {
        if (this.isReconnecting || this.reconnectAttempts >= this.maxReconnectAttempts) {
            if (this.reconnectAttempts >= this.maxReconnectAttempts) {
                console.error('Max reconnection attempts reached');
                this.emit('connection-status', 'failed');
            }
            return;
        }

        this.isReconnecting = true;
        this.reconnectAttempts++;
        
        const delay = Math.min(this.reconnectInterval * Math.pow(2, this.reconnectAttempts - 1), 30000);
        
        console.log(`Scheduling reconnection attempt ${this.reconnectAttempts} in ${delay}ms`);
        this.emit('connection-status', 'connecting');

        this.reconnectTimer = setTimeout(() => {
            if (this.isReconnecting) {
                console.log(`Reconnection attempt ${this.reconnectAttempts}`);
                this.connect();
            }
        }, delay);
    }

    /**
     * Subscribe to vessel position updates
     */
    subscribeToVesselUpdates(vesselIds = []) {
        this.send('subscribe-vessels', { vessel_ids: vesselIds });
    }

    /**
     * Unsubscribe from vessel position updates
     */
    unsubscribeFromVesselUpdates(vesselIds = []) {
        this.send('unsubscribe-vessels', { vessel_ids: vesselIds });
    }

    /**
     * Subscribe to incident updates
     */
    subscribeToIncidentUpdates() {
        this.send('subscribe-incidents');
    }

    /**
     * Subscribe to alert updates
     */
    subscribeToAlertUpdates() {
        this.send('subscribe-alerts');
    }

    /**
     * Subscribe to communication messages
     */
    subscribeToCommunications() {
        this.send('subscribe-communications');
    }

    /**
     * Send vessel position update
     */
    sendVesselPosition(vesselId, position) {
        this.send('vessel-position', {
            vessel_id: vesselId,
            ...position
        });
    }

    /**
     * Send incident report
     */
    sendIncidentReport(incident) {
        this.send('incident-report', incident);
    }

    /**
     * Send alert broadcast
     */
    sendAlert(alert) {
        this.send('alert-broadcast', alert);
    }

    /**
     * Send communication message
     */
    sendMessage(message) {
        this.send('communication-message', message);
    }

    /**
     * Request system status
     */
    requestSystemStatus() {
        this.send('system-status-request');
    }

    /**
     * Event listener management
     */
    on(event, callback) {
        if (!this.eventListeners.has(event)) {
            this.eventListeners.set(event, []);
        }
        this.eventListeners.get(event).push(callback);
    }

    off(event, callback) {
        if (this.eventListeners.has(event)) {
            const listeners = this.eventListeners.get(event);
            const index = listeners.indexOf(callback);
            if (index > -1) {
                listeners.splice(index, 1);
            }
        }
    }

    emit(event, data) {
        if (this.eventListeners.has(event)) {
            this.eventListeners.get(event).forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`Error in event listener for ${event}:`, error);
                }
            });
        }
    }

    /**
     * Get connection status
     */
    getConnectionStatus() {
        if (!this.ws) return 'disconnected';
        
        switch (this.ws.readyState) {
            case WebSocket.CONNECTING:
                return 'connecting';
            case WebSocket.OPEN:
                return 'connected';
            case WebSocket.CLOSING:
                return 'disconnecting';
            case WebSocket.CLOSED:
                return 'disconnected';
            default:
                return 'unknown';
        }
    }

    /**
     * Get connection statistics
     */
    getConnectionStats() {
        return {
            status: this.getConnectionStatus(),
            reconnectAttempts: this.reconnectAttempts,
            queuedMessages: this.messageQueue.length,
            isReconnecting: this.isReconnecting
        };
    }

    /**
     * Set WebSocket URL
     */
    setUrl(url) {
        if (this.url !== url) {
            this.url = url;
            if (this.isConnected) {
                this.disconnect();
                setTimeout(() => this.connect(), 1000);
            }
        }
    }

    /**
     * Enable/disable auto-reconnect
     */
    setAutoReconnect(enabled) {
        if (!enabled && this.isReconnecting) {
            this.isReconnecting = false;
            if (this.reconnectTimer) {
                clearTimeout(this.reconnectTimer);
                this.reconnectTimer = null;
            }
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = WebSocketManager;
}
