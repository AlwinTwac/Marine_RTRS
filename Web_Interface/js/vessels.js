/**
 * Maritime Emergency Response System - Vessel Management Module
 * Handles vessel-related functionality including adding, editing, and managing vessels
 */

class VesselManager {
    constructor() {
        this.vessels = [];
        this.currentEditingVessel = null;
    }

    /**
     * Make API request - reliable method to replace getApiClient().request
     */
    async makeRequest(method, endpoint, data = null) {
        const url = `${CONFIG.API_BASE_URL}${endpoint}`;
        console.log(`[VesselManager] Making ${method} request to:`, url);
        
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

        try {
            const response = await fetch(url, config);
            console.log(`[VesselManager] Response status: ${response.status} ${response.statusText}`);
            
            const result = await response.json();
            console.log(`[VesselManager] Response data:`, result);
            
            if (response.ok) {
                // If result already has success property, return as-is
                if (result.hasOwnProperty('success')) {
                    return result;
                }
                return { success: true, ...result };
            } else {
                return { success: false, message: result.message || `HTTP ${response.status}`, ...result };
            }
        } catch (error) {
            console.error('[VesselManager] Request failed:', error);
            return { 
                success: false, 
                message: `Network error: ${error.message}`,
                error: error.toString()
            };
        }
    }

    /**
     * Get API client instance
     */
    getApiClient() {
        if (window.API) {
            return window.API;
        }
        // Fallback: create simple request method
        return {
            request: async (method, endpoint, data = null) => {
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
        };
    }

    /**
     * Initialize vessel management
     */
    initialize() {
        console.log('Initializing vessel management...');
        this.setupEventListeners();
    }

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Form validation
        const form = document.getElementById('addVesselForm');
        if (form) {
            form.addEventListener('input', this.validateForm.bind(this));
        }

        // IMO number formatting
        const imoInput = document.getElementById('imoNumber');
        if (imoInput) {
            imoInput.addEventListener('input', this.formatIMONumber.bind(this));
        }
    }

    /**
     * Show add vessel modal
     */
    showAddVesselModal() {
        this.currentEditingVessel = null;
        this.resetForm();
        const modal = new bootstrap.Modal(document.getElementById('addVesselModal'));
        modal.show();
    }

    /**
     * Show vessel management modal
     */
    async showVesselManagement() {
        const modal = new bootstrap.Modal(document.getElementById('vesselManagementModal'));
        modal.show();
        await this.loadVesselsTable();
    }

    /**
     * Reset the vessel form
     */
    resetForm() {
        const form = document.getElementById('addVesselForm');
        if (form) {
            form.reset();
            document.getElementById('isActive').checked = true;
            
            // Update modal title
            document.getElementById('addVesselModalLabel').innerHTML = 
                '<i class="fas fa-ship me-2"></i>Add New Vessel';
            
            // Reset button text
            const submitBtn = document.querySelector('#addVesselModal .btn-primary');
            if (submitBtn) {
                submitBtn.innerHTML = '<i class="fas fa-save me-2"></i>Add Vessel';
            }
        }
    }

    /**
     * Format IMO number input
     */
    formatIMONumber(event) {
        const input = event.target;
        let value = input.value.replace(/\D/g, ''); // Remove non-digits
        
        if (value.length > 7) {
            value = value.substring(0, 7);
        }
        
        input.value = value;
        
        // Validate IMO number
        if (value.length === 7) {
            input.classList.remove('is-invalid');
            input.classList.add('is-valid');
        } else if (value.length > 0) {
            input.classList.remove('is-valid');
            input.classList.add('is-invalid');
        } else {
            input.classList.remove('is-valid', 'is-invalid');
        }
    }

    /**
     * Validate the vessel form
     */
    validateForm() {
        const form = document.getElementById('addVesselForm');
        const submitBtn = document.querySelector('#addVesselModal .btn-primary');
        
        if (form && submitBtn) {
            const isValid = form.checkValidity();
            submitBtn.disabled = !isValid;
        }
    }

    /**
     * Submit vessel form
     */
    async submitVesselForm() {
        const form = document.getElementById('addVesselForm');
        
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const formData = new FormData(form);
        const vesselData = {};
        
        // Convert FormData to object
        for (let [key, value] of formData.entries()) {
            if (value.trim() !== '') {
                vesselData[key] = value.trim();
            }
        }

        // Handle checkbox
        vesselData.is_active = document.getElementById('isActive').checked;

        // Show loading state
        const submitBtn = document.querySelector('#addVesselModal .btn-primary');
        const originalText = submitBtn.innerHTML;
        
        try {
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Saving...';
            submitBtn.disabled = true;

            let response;
            if (this.currentEditingVessel) {
                // Update existing vessel
                response = await this.makeRequest('PUT', `/vessels/${this.currentEditingVessel.vessel_id}`, vesselData);
            } else {
                // Create new vessel
                response = await this.makeRequest('POST', '/vessels', vesselData);
            }

            if (response.success) {
                // Show success message
                this.showNotification(
                    'success', 
                    this.currentEditingVessel ? 'Vessel updated successfully!' : 'Vessel added successfully!',
                    response.message
                );

                // Close modal
                const modal = bootstrap.Modal.getInstance(document.getElementById('addVesselModal'));
                modal.hide();

                // Refresh vessel list if management modal is open
                const managementModal = document.getElementById('vesselManagementModal');
                if (managementModal.classList.contains('show')) {
                    await this.loadVesselsTable();
                }

                // Refresh dashboard data
                if (window.dashboardManager) {
                    window.dashboardManager.loadDashboardData();
                }

            } else {
                throw new Error(response.message || 'Failed to save vessel');
            }

        } catch (error) {
            console.error('Error saving vessel:', error);
            this.showNotification('error', 'Error', error.message || 'Failed to save vessel');
        } finally {
            // Restore button state
            const submitBtn = document.querySelector('#addVesselModal .btn-primary');
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    }

    /**
     * Load vessels table
     */
    async loadVesselsTable() {
        const tableBody = document.getElementById('vesselsTableBody');
        
        try {
            // Show loading
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center">
                        <div class="spinner-border text-primary" role="status">
                            <span class="visually-hidden">Loading...</span>
                        </div>
                    </td>
                </tr>
            `;

            // Use makeRequest method for consistency
            const response = await this.makeRequest('GET', '/vessels');
            
            if (response.success && response.data) {
                this.vessels = response.data;
                this.renderVesselsTable();
            } else {
                throw new Error(response.message || 'Failed to load vessels');
            }

        } catch (error) {
            console.error('Error loading vessels:', error);
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center text-danger">
                        <i class="fas fa-exclamation-triangle me-2"></i>
                        Error loading vessels: ${error.message}
                    </td>
                </tr>
            `;
        }
    }

    /**
     * Render vessels table
     */
    renderVesselsTable() {
        const tableBody = document.getElementById('vesselsTableBody');
        
        if (this.vessels.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center text-muted">
                        <i class="fas fa-ship me-2"></i>
                        No vessels found
                    </td>
                </tr>
            `;
            return;
        }

        tableBody.innerHTML = this.vessels.map(vessel => `
            <tr>
                <td>
                    <strong>${vessel.vessel_name}</strong>
                    ${vessel.call_sign ? `<br><small class="text-muted">Call Sign: ${vessel.call_sign}</small>` : ''}
                </td>
                <td>${vessel.imo_number}</td>
                <td>
                    <span class="badge bg-secondary">${this.getVesselTypeLabel(vessel.vessel_type)}</span>
                </td>
                <td>${vessel.captain_name || '-'}</td>
                <td>
                    <span class="badge ${vessel.is_active ? 'bg-success' : 'bg-secondary'}">
                        ${vessel.is_active ? 'Active' : 'Inactive'}
                    </span>
                </td>
                <td>
                    <div class="btn-group btn-group-sm" role="group">
                        <button type="button" class="btn btn-outline-primary" 
                                onclick="vesselManager.editVessel(${vessel.vessel_id})" 
                                title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button type="button" class="btn btn-outline-info" 
                                onclick="vesselManager.viewVessel(${vessel.vessel_id})" 
                                title="View Details">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button type="button" class="btn btn-outline-danger" 
                                onclick="vesselManager.deleteVessel(${vessel.vessel_id})" 
                                title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    /**
     * Get vessel type label
     */
    getVesselTypeLabel(type) {
        const types = {
            'cargo': 'Cargo Ship',
            'tanker': 'Tanker',
            'passenger': 'Passenger Ship',
            'fishing': 'Fishing Vessel',
            'pleasure': 'Pleasure Craft',
            'tug': 'Tug Boat',
            'pilot': 'Pilot Vessel',
            'search_rescue': 'Search & Rescue',
            'military': 'Military Vessel',
            'research': 'Research Vessel',
            'other': 'Other'
        };
        return types[type] || type;
    }

    /**
     * Edit vessel
     */
    async editVessel(vesselId) {
        try {
            const response = await this.makeRequest('GET', `/vessels/${vesselId}`);
            
            if (response.success && response.data) {
                this.currentEditingVessel = response.data;
                this.populateForm(response.data);
                
                // Update modal title
                document.getElementById('addVesselModalLabel').innerHTML = 
                    '<i class="fas fa-edit me-2"></i>Edit Vessel';
                
                // Update button text
                const submitBtn = document.querySelector('#addVesselModal .btn-primary');
                if (submitBtn) {
                    submitBtn.innerHTML = '<i class="fas fa-save me-2"></i>Update Vessel';
                }
                
                const modal = new bootstrap.Modal(document.getElementById('addVesselModal'));
                modal.show();
            } else {
                throw new Error(response.message || 'Failed to load vessel details');
            }
        } catch (error) {
            console.error('Error loading vessel for edit:', error);
            this.showNotification('error', 'Error', error.message || 'Failed to load vessel details');
        }
    }

    /**
     * Populate form with vessel data
     */
    populateForm(vessel) {
        document.getElementById('vesselName').value = vessel.vessel_name || '';
        document.getElementById('imoNumber').value = vessel.imo_number || '';
        document.getElementById('vesselType').value = vessel.vessel_type || '';
        document.getElementById('captainName').value = vessel.captain_name || '';
        document.getElementById('contactNumber').value = vessel.emergency_contact || '';
        document.getElementById('vesselEmail').value = vessel.email || '';
        document.getElementById('vesselLength').value = vessel.length || '';
        document.getElementById('vesselWidth').value = vessel.beam || '';
        document.getElementById('vesselDraft').value = vessel.draft || '';
        document.getElementById('grossTonnage').value = vessel.gross_tonnage || '';
        document.getElementById('flagState').value = vessel.flag_state || '';
        document.getElementById('portOfRegistry').value = vessel.port_of_registry || '';
        document.getElementById('isActive').checked = vessel.is_active;
    }

    /**
     * View vessel details
     */
    async viewVessel(vesselId) {
        try {
            const response = await this.makeRequest('GET', `/vessels/${vesselId}`);
            
            if (response.success && response.data) {
                this.showVesselDetails(response.data);
            } else {
                throw new Error(response.message || 'Failed to load vessel details');
            }
        } catch (error) {
            console.error('Error loading vessel details:', error);
            this.showNotification('error', 'Error', error.message || 'Failed to load vessel details');
        }
    }

    /**
     * Show vessel details modal
     */
    showVesselDetails(vessel) {
        const modalHtml = `
            <div class="modal fade" id="vesselDetailsModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">
                                <i class="fas fa-ship me-2"></i>${vessel.vessel_name}
                            </h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row">
                                <div class="col-md-6">
                                    <h6 class="text-primary">Basic Information</h6>
                                    <table class="table table-sm">
                                        <tr><td><strong>IMO Number:</strong></td><td>${vessel.imo_number}</td></tr>
                                        <tr><td><strong>Type:</strong></td><td>${this.getVesselTypeLabel(vessel.vessel_type)}</td></tr>
                                        <tr><td><strong>Captain:</strong></td><td>${vessel.captain_name || '-'}</td></tr>
                                        <tr><td><strong>Status:</strong></td><td>
                                            <span class="badge ${vessel.is_active ? 'bg-success' : 'bg-secondary'}">
                                                ${vessel.is_active ? 'Active' : 'Inactive'}
                                            </span>
                                        </td></tr>
                                    </table>
                                </div>
                                <div class="col-md-6">
                                    <h6 class="text-primary">Technical Details</h6>
                                    <table class="table table-sm">
                                        <tr><td><strong>Length:</strong></td><td>${vessel.length ? vessel.length + ' m' : '-'}</td></tr>
                                        <tr><td><strong>Beam:</strong></td><td>${vessel.beam ? vessel.beam + ' m' : '-'}</td></tr>
                                        <tr><td><strong>Draft:</strong></td><td>${vessel.draft ? vessel.draft + ' m' : '-'}</td></tr>
                                        <tr><td><strong>Gross Tonnage:</strong></td><td>${vessel.gross_tonnage || '-'}</td></tr>
                                    </table>
                                </div>
                            </div>
                            ${vessel.current_position ? `
                                <div class="row mt-3">
                                    <div class="col-12">
                                        <h6 class="text-primary">Current Position</h6>
                                        <p><strong>Coordinates:</strong> ${vessel.current_position.latitude.toFixed(6)}, ${vessel.current_position.longitude.toFixed(6)}</p>
                                        <p><strong>Speed:</strong> ${vessel.current_position.speed_knots || 0} knots</p>
                                        <p><strong>Course:</strong> ${vessel.current_position.course_degrees || 0}°</p>
                                    </div>
                                </div>
                            ` : ''}
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                            <button type="button" class="btn btn-primary" onclick="vesselManager.editVessel(${vessel.vessel_id})">
                                <i class="fas fa-edit me-2"></i>Edit Vessel
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove existing modal
        const existingModal = document.getElementById('vesselDetailsModal');
        if (existingModal) {
            existingModal.remove();
        }

        // Add new modal
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        const modal = new bootstrap.Modal(document.getElementById('vesselDetailsModal'));
        modal.show();

        // Clean up when modal is hidden
        document.getElementById('vesselDetailsModal').addEventListener('hidden.bs.modal', function() {
            this.remove();
        });
    }

    /**
     * Delete vessel
     */
    async deleteVessel(vesselId) {
        const vessel = this.vessels.find(v => v.vessel_id === vesselId);
        if (!vessel) return;

        const confirmed = confirm(`Are you sure you want to delete vessel "${vessel.vessel_name}"?\n\nThis will mark the vessel as inactive.`);
        if (!confirmed) return;

        try {
            const response = await this.makeRequest('DELETE', `/vessels/${vesselId}`);
            
            if (response.success) {
                this.showNotification('success', 'Success', 'Vessel deleted successfully');
                await this.loadVesselsTable();
                
                // Refresh dashboard data
                if (window.dashboardManager) {
                    window.dashboardManager.loadDashboardData();
                }
            } else {
                throw new Error(response.message || 'Failed to delete vessel');
            }
        } catch (error) {
            console.error('Error deleting vessel:', error);
            this.showNotification('error', 'Error', error.message || 'Failed to delete vessel');
        }
    }

    /**
     * Search vessels
     */
    searchVessels() {
        const searchTerm = document.getElementById('vesselSearchInput').value.toLowerCase();
        
        if (!searchTerm) {
            this.renderVesselsTable();
            return;
        }

        const filteredVessels = this.vessels.filter(vessel => 
            vessel.vessel_name.toLowerCase().includes(searchTerm) ||
            vessel.imo_number.includes(searchTerm) ||
            vessel.captain_name?.toLowerCase().includes(searchTerm) ||
            vessel.vessel_type.toLowerCase().includes(searchTerm)
        );

        const tableBody = document.getElementById('vesselsTableBody');
        
        if (filteredVessels.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center text-muted">
                        <i class="fas fa-search me-2"></i>
                        No vessels found matching "${searchTerm}"
                    </td>
                </tr>
            `;
            return;
        }

        // Temporarily replace vessels array for rendering
        const originalVessels = this.vessels;
        this.vessels = filteredVessels;
        this.renderVesselsTable();
        this.vessels = originalVessels;
    }

    /**
     * Show notification
     */
    showNotification(type, title, message) {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `alert alert-${type === 'success' ? 'success' : 'danger'} alert-dismissible fade show position-fixed`;
        notification.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
        
        notification.innerHTML = `
            <strong>${title}:</strong> ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;

        document.body.appendChild(notification);

        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 5000);
    }
}

// Global functions for onclick handlers
function showAddVesselModal() {
    if (window.vesselManager) {
        window.vesselManager.showAddVesselModal();
    }
}

function showVesselManagement() {
    if (window.vesselManager) {
        window.vesselManager.showVesselManagement();
    }
}

function submitVesselForm() {
    if (window.vesselManager) {
        window.vesselManager.submitVesselForm();
    }
}

function searchVessels() {
    if (window.vesselManager) {
        window.vesselManager.searchVessels();
    }
}

// Initialize vessel manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.vesselManager = new VesselManager();
    window.vesselManager.initialize();
});
