/**
 * Maritime Emergency Response System - Communications Module
 * Handles communication-related functionality including messages and broadcasts
 */

class CommunicationsManager {
    constructor() {
        this.communications = [];
        this.currentFilter = 'all';
    }

    /**
     * Initialize communications management
     */
    initialize() {
        console.log('Initializing communications management...');
        this.loadCommunications();
    }

    /**
     * Load communications from API
     */
    async loadCommunications() {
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

// Initialize communications manager when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('Creating CommunicationsManager...');
    window.communicationsManager = new CommunicationsManager();
});
                const action = e.target.dataset.action;
                const commId = e.target.dataset.commId;
                this.handleCommunicationAction(action, commId);
            }
        });
    }

    /**
     * Setup auto-refresh for communications
     */
    setupAutoRefresh() {
        // Refresh communications every 60 seconds
        this.refreshInterval = setInterval(() => {
            if (document.getElementById('communications-section').classList.contains('active')) {
                this.loadCommunications();
            }
        }, 60000);
    }

    /**
     * Load communications from API
     */
    async loadCommunications() {
        try {
            const communicationsContent = document.getElementById('communicationsContent');

            // Show loading state
            if (communicationsContent) {
                communicationsContent.innerHTML = `
                    <div class="text-center py-5">
                        <div class="spinner-border text-primary" role="status">
                            <span class="visually-hidden">Loading communications...</span>
                        </div>
                        <p class="mt-3 text-muted">Loading communications...</p>
                    </div>
                `;
            }

            const response = await this.makeRequest('GET', '/communications');

            if (response.success) {
                this.communications = response.data || [];
                this.renderCommunications();
            } else {
                throw new Error(response.message || 'Failed to load communications');
            }

        } catch (error) {
            console.error('Error loading communications:', error);
            this.renderError('Failed to load communications: ' + error.message);
        }
    }

    /**
     * Render communications with current filters and sorting
     */
    renderCommunications() {
        const filteredCommunications = this.filterAndSortCommunications();
        const communicationsContent = document.getElementById('communicationsContent');

        if (!communicationsContent) {
            console.warn('Communications content element not found');
            return;
        }

        if (!filteredCommunications || filteredCommunications.length === 0) {
            communicationsContent.innerHTML = this.renderEmptyState();
            return;
        }

        const cards = filteredCommunications.map(comm => this.createCommunicationCard(comm)).join('');

        communicationsContent.innerHTML = `
            <div class="row mb-4">
                <div class="col-12">
                    <div class="d-flex justify-content-between align-items-center">
                        <div class="btn-group btn-group-sm" role="group">
                            <input type="radio" class="btn-check" name="comm-filter" id="filter-all" autocomplete="off" data-comm-filter="all" ${this.currentFilter === 'all' ? 'checked' : ''}>
                            <label class="btn btn-outline-primary" for="filter-all">All (${this.communications.length})</label>

                            <input type="radio" class="btn-check" name="comm-filter" id="filter-emergency" autocomplete="off" data-comm-filter="emergency" ${this.currentFilter === 'emergency' ? 'checked' : ''}>
                            <label class="btn btn-outline-danger" for="filter-emergency">Emergency (${this.communications.filter(c => c.type === 'emergency' || c.type === 'distress').length})</label>

                            <input type="radio" class="btn-check" name="comm-filter" id="filter-routine" autocomplete="off" data-comm-filter="routine" ${this.currentFilter === 'routine' ? 'checked' : ''}>
                            <label class="btn btn-outline-primary" for="filter-routine">Routine (${this.communications.filter(c => c.type === 'routine' || c.type === 'radio').length})</label>
                        </div>

                        <div class="d-flex align-items-center gap-2">
                            <select class="form-select form-select-sm" id="sortSelect" style="width: auto;">
                                <option value="newest" ${this.currentSort === 'newest' ? 'selected' : ''}>Newest First</option>
                                <option value="oldest" ${this.currentSort === 'oldest' ? 'selected' : ''}>Oldest First</option>
                                <option value="priority" ${this.currentSort === 'priority' ? 'selected' : ''}>By Priority</option>
                            </select>
                            <button class="btn btn-success btn-sm" id="sendMessageBtn">
                                <i class="fas fa-paper-plane me-1"></i>Send Message
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div class="row">
                ${cards}
            </div>
        `;

        // Add event listener for sort select
        const sortSelect = document.getElementById('sortSelect');
        if (sortSelect) {
            sortSelect.addEventListener('change', (e) => {
                this.setSort(e.target.value);
            });
        }
    }

    /**
     * Filter and sort communications
     */
    filterAndSortCommunications() {
        let filtered = [...this.communications];

        // Apply filter
        switch (this.currentFilter) {
            case 'emergency':
                filtered = filtered.filter(comm => comm.type === 'emergency' || comm.type === 'distress');
                break;
            case 'routine':
                filtered = filtered.filter(comm => comm.type === 'routine' || comm.type === 'radio' || comm.type === 'broadcast');
                break;
            case 'all':
            default:
                // No filtering
                break;
        }

        // Apply sorting
        switch (this.currentSort) {
            case 'newest':
                filtered.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
                break;
            case 'oldest':
                filtered.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
                break;
            case 'priority':
                const priorityOrder = { 'urgent': 0, 'high': 1, 'medium': 2, 'normal': 3, 'low': 4 };
                filtered.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
                break;
        }

        return filtered;
    }

    /**
     * Create communication card HTML
     */
    createCommunicationCard(comm) {
        const priorityClass = this.getPriorityClass(comm.priority);
        const typeIcon = this.getTypeIcon(comm.type);
        const statusBadge = this.getStatusBadge(comm.status);
        const timeAgo = this.getTimeAgo(new Date(comm.timestamp));

        return `
            <div class="col-12 mb-3">
                <div class="card border-${priorityClass}">
                    <div class="card-body">
                        <div class="row">
                            <div class="col-md-8">
                                <div class="d-flex align-items-start">
                                    <div class="me-3">
                                        <i class="fas fa-${typeIcon} fa-2x text-${priorityClass}"></i>
                                    </div>
                                    <div class="flex-grow-1">
                                        <div class="d-flex justify-content-between align-items-start mb-2">
                                            <div>
                                                <h6 class="mb-1">
                                                    <strong>From:</strong> ${comm.from}
                                                    <i class="fas fa-arrow-right mx-2 text-muted"></i>
                                                    <strong>To:</strong> ${comm.to}
                                                </h6>
                                                <small class="text-muted">
                                                    <i class="fas fa-clock me-1"></i>
                                                    ${timeAgo}
                                                </small>
                                            </div>
                                            <div class="text-end">
                                                ${statusBadge}
                                                <span class="badge bg-${priorityClass} ms-2">${comm.priority}</span>
                                            </div>
                                        </div>
                                        <p class="mb-0">${comm.message}</p>
                                    </div>
                                </div>
                            </div>
                            <div class="col-md-4">
                                <div class="d-flex justify-content-end align-items-center h-100">
                                    <div class="btn-group btn-group-sm">
                                        <button class="btn btn-outline-primary comm-action" data-action="view" data-comm-id="${comm.id}" title="View Details">
                                            <i class="fas fa-eye"></i>
                                        </button>
                                        <button class="btn btn-outline-success comm-action" data-action="reply" data-comm-id="${comm.id}" title="Reply">
                                            <i class="fas fa-reply"></i>
                                        </button>
                                        <button class="btn btn-outline-info comm-action" data-action="forward" data-comm-id="${comm.id}" title="Forward">
                                            <i class="fas fa-share"></i>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * Render empty state
     */
    renderEmptyState() {
        const messages = {
            all: {
                icon: 'fas fa-comments',
                title: 'No Communications',
                message: 'No recent communications found. All channels are clear.'
            },
            emergency: {
                icon: 'fas fa-exclamation-triangle',
                title: 'No Emergency Communications',
                message: 'No emergency communications at this time.'
            },
            routine: {
                icon: 'fas fa-radio',
                title: 'No Routine Communications',
                message: 'No routine communications found.'
            }
        };

        const currentMessage = messages[this.currentFilter] || messages.all;

        return `
            <div class="text-center py-5">
                <i class="${currentMessage.icon} fa-3x text-success mb-3"></i>
                <h4 class="text-muted">${currentMessage.title}</h4>
                <p class="text-muted">${currentMessage.message}</p>
                <button class="btn btn-success" id="sendMessageBtn">
                    <i class="fas fa-paper-plane me-2"></i>Send First Message
                </button>
            </div>
        `;
    }

    /**
     * Render error state
     */
    renderError(message) {
        const communicationsContent = document.getElementById('communicationsContent');
        if (communicationsContent) {
            communicationsContent.innerHTML = `
                <div class="alert alert-danger d-flex align-items-center" role="alert">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    <div>
                        <strong>Failed to load communications</strong><br>
                        ${message}
                        <button class="btn btn-sm btn-outline-danger ms-3" onclick="communicationsManager.loadCommunications()">
                            <i class="fas fa-redo me-1"></i>Try Again
                        </button>
                    </div>
                </div>
            `;
        }
    }

    /**
     * Show send message modal
     */
    showSendMessageModal() {
        const modalHtml = `
            <div class="modal fade" id="sendMessageModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">
                                <i class="fas fa-paper-plane me-2"></i>Send New Message
                            </h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="sendMessageForm">
                                <div class="row">
                                    <div class="col-md-6">
                                        <div class="mb-3">
                                            <label for="messageType" class="form-label">Message Type *</label>
                                            <select class="form-select" id="messageType" name="type" required>
                                                <option value="radio">Radio Communication</option>
                                                <option value="broadcast">Broadcast Message</option>
                                                <option value="emergency">Emergency Message</option>
                                                <option value="routine">Routine Message</option>
                                                <option value="distress">Distress Call</option>
                                            </select>
                                        </div>

                                        <div class="mb-3">
                                            <label for="priority" class="form-label">Priority *</label>
                                            <select class="form-select" id="priority" name="priority" required>
                                                <option value="low">Low</option>
                                                <option value="normal">Normal</option>
                                                <option value="medium">Medium</option>
                                                <option value="high">High</option>
                                                <option value="urgent">Urgent</option>
                                            </select>
                                        </div>

                                        <div class="mb-3">
                                            <label for="from" class="form-label">From *</label>
                                            <input type="text" class="form-control" id="from" name="from"
                                                   value="Coast Guard Station Alpha" required>
                                        </div>
                                    </div>

                                    <div class="col-md-6">
                                        <div class="mb-3">
                                            <label for="to" class="form-label">To *</label>
                                            <select class="form-select" id="to" name="to" required>
                                                <option value="All Vessels">All Vessels</option>
                                                <option value="Specific Vessel">Specific Vessel</option>
                                                <option value="Search & Rescue">Search & Rescue</option>
                                                <option value="Harbor Master">Harbor Master</option>
                                                <option value="Coast Guard">Coast Guard</option>
                                            </select>
                                        </div>

                                        <div class="mb-3">
                                            <label for="status" class="form-label">Status</label>
                                            <select class="form-select" id="status" name="status">
                                                <option value="sent">Sent</option>
                                                <option value="pending">Pending</option>
                                                <option value="delivered">Delivered</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div class="col-12">
                                        <div class="mb-3">
                                            <label for="message" class="form-label">Message *</label>
                                            <textarea class="form-control" id="message" name="message"
                                                      rows="4" required placeholder="Enter your message..."></textarea>
                                        </div>
                                    </div>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" class="btn btn-primary" onclick="communicationsManager.sendMessage()">
                                <i class="fas fa-paper-plane me-2"></i>Send Message
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
        const modal = new bootstrap.Modal(document.getElementById('sendMessageModal'));
        modal.show();

        // Remove modal from DOM after hiding
        document.getElementById('sendMessageModal').addEventListener('hidden.bs.modal', () => {
            document.getElementById('sendMessageModal').remove();
        });
    }

    /**
     * Send new message
     */
    async sendMessage() {
        const form = document.getElementById('sendMessageForm');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const formData = new FormData(form);
        const messageData = {
            type: formData.get('type'),
            from: formData.get('from'),
            to: formData.get('to'),
            message: formData.get('message'),
            priority: formData.get('priority'),
            status: formData.get('status') || 'sent',
            timestamp: new Date().toISOString()
        };

        try {
            const response = await this.makeRequest('POST', '/communications', messageData);
            if (response.success) {
                // Close modal and refresh
                bootstrap.Modal.getInstance(document.getElementById('sendMessageModal')).hide();
                this.loadCommunications();

                // Show success message
                window.mersApp.showSuccess('Message sent successfully');
            } else {
                throw new Error(response.message || 'Failed to send message');
            }
        } catch (error) {
            console.error('Failed to send message:', error);
            window.mersApp.showError('Failed to send message: ' + error.message);
        }
    }

    /**
     * Handle communication actions
     */
    handleCommunicationAction(action, commId) {
        switch (action) {
            case 'view':
                this.viewCommunication(commId);
                break;
            case 'reply':
                this.showReplyModal(commId);
                break;
            case 'forward':
                this.showForwardModal(commId);
                break;
            default:
                console.log('Unknown action:', action);
        }
    }

    /**
     * Show reply modal
     */
    showReplyModal(commId) {
        const comm = this.communications.find(c => c.id == commId);
        if (!comm) return;

        const modalHtml = `
            <div class="modal fade" id="replyModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Reply to ${comm.from}</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <p><strong>Original:</strong> ${comm.message}</p>
                            <div class="mb-3">
                                <label for="replyMessage" class="form-label">Your Reply</label>
                                <textarea class="form-control" id="replyMessage" rows="3" placeholder="Enter your reply..."></textarea>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" class="btn btn-primary" onclick="communicationsManager.sendReply(${commId})">
                                <i class="fas fa-reply me-1"></i>Send Reply
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
        const modal = new bootstrap.Modal(document.getElementById('replyModal'));
        modal.show();

        // Remove modal from DOM after hiding
        document.getElementById('replyModal').addEventListener('hidden.bs.modal', () => {
            document.getElementById('replyModal').remove();
        });
    }

    /**
     * Send reply
     */
    async sendReply(originalCommId) {
        const replyText = document.getElementById('replyMessage').value.trim();
        if (!replyText) {
            window.mersApp.showError('Please enter a reply message');
            return;
        }

        const originalComm = this.communications.find(c => c.id == originalCommId);
        const replyData = {
            type: 'radio',
            from: 'Coast Guard Station Alpha',
            to: originalComm.from,
            message: replyText,
            priority: 'normal',
            status: 'sent',
            timestamp: new Date().toISOString()
        };

        try {
            const response = await this.makeRequest('POST', '/communications', replyData);
            if (response.success) {
                bootstrap.Modal.getInstance(document.getElementById('replyModal')).hide();
                this.loadCommunications();
                window.mersApp.showSuccess('Reply sent successfully');
            } else {
                throw new Error(response.message || 'Failed to send reply');
            }
        } catch (error) {
            console.error('Failed to send reply:', error);
            window.mersApp.showError('Failed to send reply: ' + error.message);
        }
    }

    /**
     * Show forward modal
     */
    showForwardModal(commId) {
        const comm = this.communications.find(c => c.id == commId);
        if (!comm) return;

        const modalHtml = `
            <div class="modal fade" id="forwardModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Forward Message</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="mb-3">
                                <label for="forwardTo" class="form-label">Forward To</label>
                                <select class="form-select" id="forwardTo">
                                    <option value="All Vessels">All Vessels</option>
                                    <option value="Search & Rescue">Search & Rescue</option>
                                    <option value="Harbor Master">Harbor Master</option>
                                    <option value="Coast Guard">Coast Guard</option>
                                </select>
                            </div>
                            <p><strong>Original message:</strong> ${comm.message}</p>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" class="btn btn-primary" onclick="communicationsManager.forwardMessage(${commId})">
                                <i class="fas fa-share me-1"></i>Forward
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
        const modal = new bootstrap.Modal(document.getElementById('forwardModal'));
        modal.show();

        // Remove modal from DOM after hiding
        document.getElementById('forwardModal').addEventListener('hidden.bs.modal', () => {
            document.getElementById('forwardModal').remove();
        });
    }

    /**
     * Forward message
     */
    async forwardMessage(originalCommId) {
        const forwardTo = document.getElementById('forwardTo').value;
        const originalComm = this.communications.find(c => c.id == originalCommId);

        const forwardData = {
            type: originalComm.type,
            from: 'Coast Guard Station Alpha',
            to: forwardTo,
            message: `FWD: ${originalComm.message}`,
            priority: originalComm.priority,
            status: 'sent',
            timestamp: new Date().toISOString()
        };

        try {
            const response = await this.makeRequest('POST', '/communications', forwardData);
            if (response.success) {
                bootstrap.Modal.getInstance(document.getElementById('forwardModal')).hide();
                this.loadCommunications();
                window.mersApp.showSuccess('Message forwarded successfully');
            } else {
                throw new Error(response.message || 'Failed to forward message');
            }
        } catch (error) {
            console.error('Failed to forward message:', error);
            window.mersApp.showError('Failed to forward message: ' + error.message);
        }
    }

    /**
     * View communication details
     */
    viewCommunication(commId) {
        const comm = this.communications.find(c => c.id == commId);
        if (!comm) return;

        // Show detailed view modal
        const modalHtml = this.createCommunicationDetailsModal(comm);
        document.body.insertAdjacentHTML('beforeend', modalHtml);

        const modal = new bootstrap.Modal(document.getElementById('commDetailsModal'));
        modal.show();

        // Remove modal from DOM after hiding
        document.getElementById('commDetailsModal').addEventListener('hidden.bs.modal', () => {
            document.getElementById('commDetailsModal').remove();
        });
    }

    /**
     * Create communication details modal
     */
    createCommunicationDetailsModal(comm) {
        const priorityClass = this.getPriorityClass(comm.priority);
        const typeIcon = this.getTypeIcon(comm.type);
        const statusBadge = this.getStatusBadge(comm.status);

        return `
            <div class="modal fade" id="commDetailsModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">
                                <i class="fas fa-${typeIcon} me-2"></i>Communication Details
                            </h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row">
                                <div class="col-md-8">
                                    <h6>Message Content</h6>
                                    <p>${comm.message}</p>

                                    <h6 class="mt-4">Details</h6>
                                    <table class="table table-sm">
                                        <tr><td class="fw-bold">From:</td><td>${comm.from}</td></tr>
                                        <tr><td class="fw-bold">To:</td><td>${comm.to}</td></tr>
                                        <tr><td class="fw-bold">Type:</td><td>${comm.type}</td></tr>
                                        <tr><td class="fw-bold">Priority:</td><td>
                                            <span class="badge bg-${priorityClass}">${comm.priority}</span>
                                        </td></tr>
                                        <tr><td class="fw-bold">Status:</td><td>${statusBadge}</td></tr>
                                        <tr><td class="fw-bold">Sent:</td><td>${new Date(comm.timestamp).toLocaleString()}</td></tr>
                                    </table>
                                </div>
                                <div class="col-md-4">
                                    <h6>Quick Actions</h6>
                                    <div class="d-grid gap-2">
                                        <button class="btn btn-success" onclick="communicationsManager.showReplyModal(${comm.id})">
                                            <i class="fas fa-reply me-1"></i>Reply
                                        </button>
                                        <button class="btn btn-info" onclick="communicationsManager.showForwardModal(${comm.id})">
                                            <i class="fas fa-share me-1"></i>Forward
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * Set current filter
     */
    setFilter(filter) {
        this.currentFilter = filter;
        this.renderCommunications();

        // Update radio button states
        document.querySelectorAll('[name="comm-filter"]').forEach(radio => {
            radio.checked = radio.id === `filter-${filter}`;
        });
    }

    /**
     * Set current sort
     */
    setSort(sort) {
        this.currentSort = sort;
        this.renderCommunications();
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
     * Show error message
     */
    showError(message) {
        const communicationsContent = document.getElementById('communicationsContent');
        if (communicationsContent) {
            communicationsContent.innerHTML = `
                <div class="row">
                    <div class="col-12">
                        <div class="card border-danger">
                            <div class="card-body text-center py-5">
                                <div class="mb-4">
                                    <i class="fas fa-exclamation-triangle fa-3x text-danger"></i>
                                </div>
                                <h5 class="text-danger mb-3">Error Loading Communications</h5>
                                <p class="text-muted mb-4">${message}</p>
                                <button class="btn btn-outline-primary" onclick="communicationsManager.loadCommunications()">
                                    <i class="fas fa-sync-alt me-2"></i>Try Again
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }
    }
}

// Initialize communications manager globally
window.communicationsManager = new CommunicationsManager();
