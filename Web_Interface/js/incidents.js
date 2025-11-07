/**
 * Maritime Emergency Response System - Incidents Management Module
 * Handles incident reporting, tracking, and management functionality
 */

class IncidentsManager {
    constructor() {
        this.incidents = [];
        this.currentFilter = 'all';
        this.currentSort = 'newest';
    }

    /**
     * Initialize incidents management
     */
    initialize() {
        console.log('Initializing incidents management...');
        this.setupEventListeners();
        this.loadIncidents();
        this.setupAutoRefresh();
    }

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Filter buttons
        document.addEventListener('click', (e) => {
            if (e.target.matches('[data-incident-filter]')) {
                this.setFilter(e.target.dataset.incidentFilter);
            }
        });

        // Sort buttons
        document.addEventListener('click', (e) => {
            if (e.target.matches('[data-incident-sort]')) {
                this.setSort(e.target.dataset.incidentSort);
            }
        });

        // Create incident button
        document.addEventListener('click', (e) => {
            if (e.target.matches('#createIncidentBtn') || e.target.closest('#createIncidentBtn')) {
                this.showCreateIncidentModal();
            }
        });

        // Incident actions
        document.addEventListener('click', (e) => {
            if (e.target.matches('.incident-action')) {
                const action = e.target.dataset.action;
                const incidentId = e.target.dataset.incidentId;
                this.handleIncidentAction(action, incidentId);
            }
        });
    }

    /**
     * Setup auto-refresh for incidents
     */
    setupAutoRefresh() {
        // Refresh incidents every 30 seconds
        this.refreshInterval = setInterval(() => {
            if (document.getElementById('incidents-section').classList.contains('active')) {
                this.loadIncidents();
            }
        }, 30000);
    }

    /**
     * Load incidents from API
     */
    async loadIncidents() {
        try {
            const incidentsContent = document.getElementById('incidentsContent');

            // Show loading state
            if (incidentsContent) {
                incidentsContent.innerHTML = `
                    <div class="text-center py-5">
                        <div class="spinner-border text-primary" role="status">
                            <span class="visually-hidden">Loading incidents...</span>
                        </div>
                        <p class="mt-3 text-muted">Loading incidents...</p>
                    </div>
                `;
            }

            const response = await API.get('/incidents');

            if (!response.success) {
                throw new Error(response.message || 'Failed to load incidents');
            }

            const incidents = Array.isArray(response.data?.data) ? response.data.data : response.data;
            this.incidents = incidents || [];

            this.renderIncidents();

        } catch (error) {
            console.error('Failed to load incidents:', error);
            this.renderError('Failed to load incidents. Please try again.');
        }
    }

    /**
     * Render incidents with current filters and sorting
     */
    renderIncidents() {
        const filteredIncidents = this.filterAndSortIncidents();
        const incidentsContent = document.getElementById('incidentsContent');

        if (!incidentsContent) return;

        if (!filteredIncidents || filteredIncidents.length === 0) {
            incidentsContent.innerHTML = this.renderEmptyState();
            return;
        }

        const cards = filteredIncidents.map(incident => this.createIncidentCard(incident)).join('');

        incidentsContent.innerHTML = `
            <div class="row mb-4">
                <div class="col-12">
                    <div class="d-flex justify-content-between align-items-center">
                        <div class="btn-group btn-group-sm" role="group">
                            <input type="radio" class="btn-check" name="incident-filter" id="filter-all" autocomplete="off" data-incident-filter="all" ${this.currentFilter === 'all' ? 'checked' : ''}>
                            <label class="btn btn-outline-primary" for="filter-all">All (${this.incidents.length})</label>

                            <input type="radio" class="btn-check" name="incident-filter" id="filter-active" autocomplete="off" data-incident-filter="active" ${this.currentFilter === 'active' ? 'checked' : ''}>
                            <label class="btn btn-outline-primary" for="filter-active">Active (${this.incidents.filter(i => i.status === 'active' || i.status === 'reported').length})</label>

                            <input type="radio" class="btn-check" name="incident-filter" id="filter-critical" autocomplete="off" data-incident-filter="critical" ${this.currentFilter === 'critical' ? 'checked' : ''}>
                            <label class="btn btn-outline-danger" for="filter-critical">Critical (${this.incidents.filter(i => i.severity === 'critical').length})</label>
                        </div>

                        <div class="d-flex align-items-center gap-2">
                            <select class="form-select form-select-sm" id="sortSelect" style="width: auto;">
                                <option value="newest" ${this.currentSort === 'newest' ? 'selected' : ''}>Newest First</option>
                                <option value="oldest" ${this.currentSort === 'oldest' ? 'selected' : ''}>Oldest First</option>
                                <option value="severity" ${this.currentSort === 'severity' ? 'selected' : ''}>By Severity</option>
                                <option value="status" ${this.currentSort === 'status' ? 'selected' : ''}>By Status</option>
                            </select>
                            <button class="btn btn-success btn-sm" id="createIncidentBtn">
                                <i class="fas fa-plus me-1"></i>Report Incident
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
     * Filter and sort incidents
     */
    filterAndSortIncidents() {
        let filtered = [...this.incidents];

        // Apply filter
        switch (this.currentFilter) {
            case 'active':
                filtered = filtered.filter(incident => incident.status === 'active' || incident.status === 'reported');
                break;
            case 'critical':
                filtered = filtered.filter(incident => incident.severity === 'critical');
                break;
            case 'all':
            default:
                // No filtering
                break;
        }

        // Apply sorting
        switch (this.currentSort) {
            case 'newest':
                filtered.sort((a, b) => new Date(b.reported_at || b.created_at) - new Date(a.reported_at || a.created_at));
                break;
            case 'oldest':
                filtered.sort((a, b) => new Date(a.reported_at || a.created_at) - new Date(b.reported_at || b.created_at));
                break;
            case 'severity':
                const severityOrder = { 'critical': 0, 'high': 1, 'medium': 2, 'low': 3 };
                filtered.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
                break;
            case 'status':
                filtered.sort((a, b) => a.status.localeCompare(b.status));
                break;
        }

        return filtered;
    }

    /**
     * Create incident card HTML
     */
    createIncidentCard(incident) {
        const severity = CONFIG.INCIDENT_SEVERITY[incident.severity] || CONFIG.INCIDENT_SEVERITY.medium;
        const status = CONFIG.INCIDENT_STATUS[incident.status] || CONFIG.INCIDENT_STATUS.reported;
        const incidentType = CONFIG.INCIDENT_TYPES[incident.incident_type] || CONFIG.INCIDENT_TYPES.other;

        const reportedTime = incident.reported_at ? new Date(incident.reported_at).toLocaleString() : 'Unknown';
        const timeAgo = this.getTimeAgo(new Date(incident.reported_at || incident.created_at));

        const position = incident.latitude && incident.longitude ?
            `${incident.latitude.toFixed(4)}, ${incident.longitude.toFixed(4)}` : 'Unknown location';

        return `
            <div class="col-xl-4 col-lg-6 mb-4">
                <div class="card h-100 incident-card border-${severity.border || 'secondary'}">
                    <div class="card-header d-flex justify-content-between align-items-center bg-light">
                        <div>
                            <span class="badge" style="background-color: ${severity.color};">${severity.name}</span>
                            <span class="badge ms-1" style="background-color: ${status.color};">${status.name}</span>
                        </div>
                        <small class="text-muted">${timeAgo}</small>
                    </div>
                    <div class="card-body">
                        <h5 class="card-title mb-2">
                            <i class="fas ${incidentType.icon} me-2" style="color: ${incidentType.color}"></i>
                            ${incident.incident_number || 'Incident #' + incident.incident_id}
                        </h5>
                        <p class="card-text text-muted mb-3">${incident.description || 'No description provided.'}</p>

                        <div class="row g-2 mb-3">
                            <div class="col-6">
                                <small class="text-muted d-block">Type</small>
                                <span class="fw-medium">${incidentType.name}</span>
                            </div>
                            <div class="col-6">
                                <small class="text-muted d-block">Casualties</small>
                                <span class="fw-medium">${incident.casualties || 0}</span>
                            </div>
                            <div class="col-12">
                                <small class="text-muted d-block">Location</small>
                                <span class="fw-medium">${position}</span>
                            </div>
                            <div class="col-12">
                                <small class="text-muted d-block">Reported</small>
                                <span class="fw-medium">${reportedTime}</span>
                            </div>
                        </div>

                        <div class="d-flex gap-2">
                            <button class="btn btn-sm btn-outline-primary flex-fill incident-action"
                                    data-action="view" data-incident-id="${incident.incident_id}">
                                <i class="fas fa-eye me-1"></i>View Details
                            </button>
                            <button class="btn btn-sm btn-outline-warning flex-fill incident-action"
                                    data-action="update" data-incident-id="${incident.incident_id}">
                                <i class="fas fa-edit me-1"></i>Update
                            </button>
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
                icon: 'fas fa-check-circle',
                title: 'No Incidents',
                message: 'All systems are operating normally. No incidents have been reported.'
            },
            active: {
                icon: 'fas fa-info-circle',
                title: 'No Active Incidents',
                message: 'There are currently no active incidents requiring attention.'
            },
            critical: {
                icon: 'fas fa-thumbs-up',
                title: 'No Critical Incidents',
                message: 'Good news! No critical incidents are currently active.'
            }
        };

        const currentMessage = messages[this.currentFilter] || messages.all;

        return `
            <div class="text-center py-5">
                <i class="${currentMessage.icon} fa-3x text-success mb-3"></i>
                <h4 class="text-muted">${currentMessage.title}</h4>
                <p class="text-muted">${currentMessage.message}</p>
                <button class="btn btn-success" id="createIncidentBtn">
                    <i class="fas fa-plus me-2"></i>Report New Incident
                </button>
            </div>
        `;
    }

    /**
     * Render error state
     */
    renderError(message) {
        const incidentsContent = document.getElementById('incidentsContent');
        if (incidentsContent) {
            incidentsContent.innerHTML = `
                <div class="alert alert-danger d-flex align-items-center" role="alert">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    <div>
                        <strong>Failed to load incidents</strong><br>
                        ${message}
                        <button class="btn btn-sm btn-outline-danger ms-3" onclick="incidentsManager.loadIncidents()">
                            <i class="fas fa-redo me-1"></i>Try Again
                        </button>
                    </div>
                </div>
            `;
        }
    }

    /**
     * Set current filter
     */
    setFilter(filter) {
        this.currentFilter = filter;
        this.renderIncidents();

        // Update radio button states
        document.querySelectorAll('[name="incident-filter"]').forEach(radio => {
            radio.checked = radio.id === `filter-${filter}`;
        });
    }

    /**
     * Set current sort
     */
    setSort(sort) {
        this.currentSort = sort;
        this.renderIncidents();
    }

    /**
     * Handle incident actions
     */
    handleIncidentAction(action, incidentId) {
        switch (action) {
            case 'view':
                this.showIncidentDetails(incidentId);
                break;
            case 'update':
                this.showUpdateIncidentModal(incidentId);
                break;
            case 'resolve':
                this.resolveIncident(incidentId);
                break;
            default:
                console.log('Unknown action:', action);
        }
    }

    /**
     * Show incident details modal
     */
    showIncidentDetails(incidentId) {
        const incident = this.incidents.find(i => i.incident_id == incidentId);
        if (!incident) return;

        // Create and show modal
        const modalHtml = this.createIncidentDetailsModal(incident);
        document.body.insertAdjacentHTML('beforeend', modalHtml);

        const modal = new bootstrap.Modal(document.getElementById('incidentDetailsModal'));
        modal.show();

        // Remove modal from DOM after hiding
        document.getElementById('incidentDetailsModal').addEventListener('hidden.bs.modal', () => {
            document.getElementById('incidentDetailsModal').remove();
        });
    }

    /**
     * Create incident details modal HTML
     */
    createIncidentDetailsModal(incident) {
        const severity = CONFIG.INCIDENT_SEVERITY[incident.severity] || CONFIG.INCIDENT_SEVERITY.medium;
        const status = CONFIG.INCIDENT_STATUS[incident.status] || CONFIG.INCIDENT_STATUS.reported;
        const incidentType = CONFIG.INCIDENT_TYPES[incident.incident_type] || CONFIG.INCIDENT_TYPES.other;

        return `
            <div class="modal fade" id="incidentDetailsModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">
                                <i class="fas ${incidentType.icon} me-2"></i>
                                Incident ${incident.incident_number || '#' + incident.incident_id}
                            </h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row">
                                <div class="col-md-8">
                                    <h6>Description</h6>
                                    <p>${incident.description || 'No description provided.'}</p>

                                    <h6 class="mt-4">Details</h6>
                                    <table class="table table-sm">
                                        <tr><td class="fw-bold">Type:</td><td>${incidentType.name}</td></tr>
                                        <tr><td class="fw-bold">Severity:</td><td>
                                            <span class="badge" style="background-color: ${severity.color}">${severity.name}</span>
                                        </td></tr>
                                        <tr><td class="fw-bold">Status:</td><td>
                                            <span class="badge" style="background-color: ${status.color}">${status.name}</span>
                                        </td></tr>
                                        <tr><td class="fw-bold">Casualties:</td><td>${incident.casualties || 0}</td></tr>
                                        <tr><td class="fw-bold">Location:</td><td>
                                            ${incident.latitude && incident.longitude ?
                                                `${incident.latitude.toFixed(6)}, ${incident.longitude.toFixed(6)}` :
                                                'Unknown location'}
                                        </td></tr>
                                        <tr><td class="fw-bold">Reported:</td><td>
                                            ${incident.reported_at ? new Date(incident.reported_at).toLocaleString() : 'Unknown'}
                                        </td></tr>
                                        ${incident.resolved_at ? `<tr><td class="fw-bold">Resolved:</td><td>${new Date(incident.resolved_at).toLocaleString()}</td></tr>` : ''}
                                    </table>
                                </div>
                                <div class="col-md-4">
                                    <h6>Quick Actions</h6>
                                    <div class="d-grid gap-2">
                                        <button class="btn btn-warning" onclick="incidentsManager.showUpdateIncidentModal(${incident.incident_id})">
                                            <i class="fas fa-edit me-1"></i>Update Status
                                        </button>
                                        <button class="btn btn-success" onclick="incidentsManager.resolveIncident(${incident.incident_id})">
                                            <i class="fas fa-check me-1"></i>Mark Resolved
                                        </button>
                                        <button class="btn btn-info" onclick="incidentsManager.showIncidentOnMap(${incident.incident_id})">
                                            <i class="fas fa-map-marker-alt me-1"></i>Show on Map
                                        </button>
                                    </div>

                                    ${incident.vessel_id ? `
                                        <h6 class="mt-4">Related Vessel</h6>
                                        <p><i class="fas fa-ship me-1"></i>${incident.vessel_name || 'Vessel #' + incident.vessel_id}</p>
                                    ` : ''}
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
     * Show create incident modal
     */
    showCreateIncidentModal() {
        const modalHtml = `
            <div class="modal fade" id="createIncidentModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">
                                <i class="fas fa-plus me-2"></i>Report New Incident
                            </h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="createIncidentForm">
                                <div class="row">
                                    <div class="col-md-6">
                                        <div class="mb-3">
                                            <label for="incidentType" class="form-label">Incident Type *</label>
                                            <select class="form-select" id="incidentType" name="incident_type" required>
                                                <option value="">Select type</option>
                                                <option value="collision">Collision</option>
                                                <option value="grounding">Grounding</option>
                                                <option value="fire">Fire</option>
                                                <option value="flooding">Flooding</option>
                                                <option value="man_overboard">Man Overboard</option>
                                                <option value="medical_emergency">Medical Emergency</option>
                                                <option value="mechanical_failure">Mechanical Failure</option>
                                                <option value="piracy">Piracy</option>
                                                <option value="weather">Weather Emergency</option>
                                                <option value="other">Other</option>
                                            </select>
                                        </div>

                                        <div class="mb-3">
                                            <label for="severity" class="form-label">Severity *</label>
                                            <select class="form-select" id="severity" name="severity" required>
                                                <option value="low">Low</option>
                                                <option value="medium">Medium</option>
                                                <option value="high">High</option>
                                                <option value="critical">Critical</option>
                                            </select>
                                        </div>

                                        <div class="mb-3">
                                            <label for="casualties" class="form-label">Casualties</label>
                                            <input type="number" class="form-control" id="casualties" name="casualties" min="0">
                                        </div>
                                    </div>

                                    <div class="col-md-6">
                                        <div class="mb-3">
                                            <label for="latitude" class="form-label">Latitude</label>
                                            <input type="number" class="form-control" id="latitude" name="latitude"
                                                   step="0.000001" placeholder="40.7128">
                                        </div>

                                        <div class="mb-3">
                                            <label for="longitude" class="form-label">Longitude</label>
                                            <input type="number" class="form-control" id="longitude" name="longitude"
                                                   step="0.000001" placeholder="-74.0060">
                                        </div>

                                        <div class="mb-3">
                                            <label for="relatedVessel" class="form-label">Related Vessel</label>
                                            <select class="form-select" id="relatedVessel" name="vessel_id">
                                                <option value="">Select vessel (optional)</option>
                                                <!-- Vessels will be loaded dynamically -->
                                            </select>
                                        </div>
                                    </div>

                                    <div class="col-12">
                                        <div class="mb-3">
                                            <label for="description" class="form-label">Description *</label>
                                            <textarea class="form-control" id="description" name="description"
                                                      rows="4" required placeholder="Describe the incident..."></textarea>
                                        </div>
                                    </div>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" class="btn btn-primary" onclick="incidentsManager.createIncident()">
                                <i class="fas fa-save me-2"></i>Report Incident
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
        const modal = new bootstrap.Modal(document.getElementById('createIncidentModal'));
        modal.show();

        // Load vessels for the dropdown
        this.loadVesselsForDropdown();

        // Remove modal from DOM after hiding
        document.getElementById('createIncidentModal').addEventListener('hidden.bs.modal', () => {
            document.getElementById('createIncidentModal').remove();
        });
    }

    /**
     * Load vessels for dropdown
     */
    async loadVesselsForDropdown() {
        try {
            const response = await API.get('/vessels');
            if (response.success) {
                const vessels = Array.isArray(response.data?.data) ? response.data.data : response.data;
                const select = document.getElementById('relatedVessel');

                if (vessels && vessels.length > 0) {
                    const options = vessels.map(vessel =>
                        `<option value="${vessel.vessel_id}">${vessel.vessel_name} (${vessel.imo_number})</option>`
                    ).join('');
                    select.innerHTML += options;
                }
            }
        } catch (error) {
            console.error('Failed to load vessels for dropdown:', error);
        }
    }

    /**
     * Create new incident
     */
    async createIncident() {
        const form = document.getElementById('createIncidentForm');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const formData = new FormData(form);
        const incidentData = {
            incident_type: formData.get('incident_type'),
            severity: formData.get('severity'),
            description: formData.get('description'),
            casualties: parseInt(formData.get('casualties')) || 0,
            latitude: parseFloat(formData.get('latitude')) || null,
            longitude: parseFloat(formData.get('longitude')) || null,
            vessel_id: formData.get('vessel_id') || null,
            reported_at: new Date().toISOString()
        };

        try {
            const response = await API.post('/incidents', incidentData);
            if (response.success) {
                // Close modal and refresh
                bootstrap.Modal.getInstance(document.getElementById('createIncidentModal')).hide();
                this.loadIncidents();

                // Show success message
                window.mersApp.showSuccess('Incident reported successfully');

                // Update dashboard count
                if (window.mersApp) {
                    const currentCount = parseInt(document.getElementById('activeIncidentsCount').textContent) || 0;
                    document.getElementById('activeIncidentsCount').textContent = currentCount + 1;
                }
            } else {
                throw new Error(response.message || 'Failed to create incident');
            }
        } catch (error) {
            console.error('Failed to create incident:', error);
            window.mersApp.showError('Failed to report incident: ' + error.message);
        }
    }

    /**
     * Show update incident modal
     */
    showUpdateIncidentModal(incidentId) {
        const incident = this.incidents.find(i => i.incident_id == incidentId);
        if (!incident) return;

        const modalHtml = `
            <div class="modal fade" id="updateIncidentModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Update Incident Status</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <p><strong>Incident:</strong> ${incident.incident_number || '#' + incident.incident_id}</p>
                            <div class="mb-3">
                                <label for="updateStatus" class="form-label">New Status</label>
                                <select class="form-select" id="updateStatus">
                                    <option value="reported" ${incident.status === 'reported' ? 'selected' : ''}>Reported</option>
                                    <option value="investigating" ${incident.status === 'investigating' ? 'selected' : ''}>Investigating</option>
                                    <option value="responding" ${incident.status === 'responding' ? 'selected' : ''}>Responding</option>
                                    <option value="contained" ${incident.status === 'contained' ? 'selected' : ''}>Contained</option>
                                    <option value="resolved" ${incident.status === 'resolved' ? 'selected' : ''}>Resolved</option>
                                </select>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" class="btn btn-primary" onclick="incidentsManager.updateIncidentStatus(${incidentId})">
                                <i class="fas fa-save me-1"></i>Update Status
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
        const modal = new bootstrap.Modal(document.getElementById('updateIncidentModal'));
        modal.show();

        // Remove modal from DOM after hiding
        document.getElementById('updateIncidentModal').addEventListener('hidden.bs.modal', () => {
            document.getElementById('updateIncidentModal').remove();
        });
    }

    /**
     * Update incident status
     */
    async updateIncidentStatus(incidentId) {
        const status = document.getElementById('updateStatus').value;

        try {
            const response = await API.put(`/incidents/${incidentId}`, { status });
            if (response.success) {
                bootstrap.Modal.getInstance(document.getElementById('updateIncidentModal')).hide();
                this.loadIncidents();
                window.mersApp.showSuccess('Incident status updated');
            } else {
                throw new Error(response.message || 'Failed to update incident');
            }
        } catch (error) {
            console.error('Failed to update incident:', error);
            window.mersApp.showError('Failed to update incident: ' + error.message);
        }
    }

    /**
     * Resolve incident
     */
    async resolveIncident(incidentId) {
        if (!confirm('Are you sure you want to mark this incident as resolved?')) {
            return;
        }

        try {
            const response = await API.put(`/incidents/${incidentId}`, {
                status: 'resolved',
                resolved_at: new Date().toISOString()
            });

            if (response.success) {
                this.loadIncidents();
                window.mersApp.showSuccess('Incident marked as resolved');

                // Update dashboard count
                if (window.mersApp) {
                    const currentCount = parseInt(document.getElementById('activeIncidentsCount').textContent) || 0;
                    document.getElementById('activeIncidentsCount').textContent = Math.max(0, currentCount - 1);
                }
            } else {
                throw new Error(response.message || 'Failed to resolve incident');
            }
        } catch (error) {
            console.error('Failed to resolve incident:', error);
            window.mersApp.showError('Failed to resolve incident: ' + error.message);
        }
    }

    /**
     * Show incident on map
     */
    showIncidentOnMap(incidentId) {
        const incident = this.incidents.find(i => i.incident_id == incidentId);
        if (!incident || !incident.latitude || !incident.longitude) {
            window.mersApp.showError('Incident location not available');
            return;
        }

        // Navigate to dashboard and center map on incident
        window.mersApp.navigateToSection('dashboard');
        if (window.mersApp.map) {
            window.mersApp.map.setMapView(incident.latitude, incident.longitude, 14);
        }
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
     * Cleanup
     */
    destroy() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
        }
    }
}

// Initialize incidents manager globally
window.incidentsManager = new IncidentsManager();
