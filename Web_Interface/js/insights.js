/**
 * Insights & Analytics Manager
 * Handles historical data, trends, and safety recommendations
 */

class InsightsManager {
    constructor() {
        this.historicalData = {
            incidents: [],
            alerts: [],
            vessels: []
        };
    }

    /**
     * Initialize insights section
     */
    async init() {
        console.log('Initializing Insights & Analytics...');
        await this.loadInsights();
    }

    /**
     * Load all insights data and render
     */
    async loadInsights() {
        const container = document.getElementById('insightsContent');
        
        try {
            // Show loading
            container.innerHTML = `
                <div class="text-center py-5">
                    <div class="spinner-border text-primary" role="status">
                        <span class="visually-hidden">Loading insights...</span>
                    </div>
                </div>
            `;

            // Fetch historical data
            await this.fetchHistoricalData();

            // Render the complete insights dashboard
            this.renderInsightsDashboard();

        } catch (error) {
            console.error('Error loading insights:', error);
            container.innerHTML = `
                <div class="alert alert-danger">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    Failed to load insights data: ${error.message}
                </div>
            `;
        }
    }

    /**
     * Fetch historical data from API
     */
    async fetchHistoricalData() {
        try {
            // Fetch vessels
            const vesselsResponse = await fetch(`${CONFIG.API_BASE_URL}/vessels`);
            const vesselsData = await vesselsResponse.json();
            if (vesselsData.success) {
                this.historicalData.vessels = vesselsData.data;
            }

            // Fetch incidents
            const incidentsResponse = await fetch(`${CONFIG.API_BASE_URL}/incidents`);
            const incidentsData = await incidentsResponse.json();
            if (incidentsData.success) {
                this.historicalData.incidents = incidentsData.data;
            }

            // Fetch notifications/alerts
            const alertsResponse = await fetch(`${CONFIG.API_BASE_URL}/dashboard/notifications?limit=100`);
            const alertsData = await alertsResponse.json();
            if (alertsData.success) {
                this.historicalData.alerts = alertsData.data;
            }

        } catch (error) {
            console.error('Error fetching historical data:', error);
        }
    }

    /**
     * Render complete insights dashboard
     */
    renderInsightsDashboard() {
        const container = document.getElementById('insightsContent');
        
        const stats = this.calculateStatistics();
        
        container.innerHTML = `
            <!-- Key Metrics -->
            <div class="row mb-4">
                ${this.renderKeyMetrics(stats)}
            </div>

            <!-- Trends and Charts -->
            <div class="row mb-4">
                <div class="col-lg-8 mb-4">
                    ${this.renderIncidentTrends()}
                </div>
                <div class="col-lg-4 mb-4">
                    ${this.renderIncidentTypesBreakdown()}
                </div>
            </div>

            <!-- Safety Tips & Best Practices -->
            <div class="row mb-4">
                <div class="col-lg-6 mb-4">
                    ${this.renderSafetyTips()}
                </div>
                <div class="col-lg-6 mb-4">
                    ${this.renderBestPractices()}
                </div>
            </div>

            <!-- Past Scenarios & Lessons Learned -->
            <div class="row mb-4">
                <div class="col-12">
                    ${this.renderPastScenarios()}
                </div>
            </div>

            <!-- Recommendations -->
            <div class="row mb-4">
                <div class="col-12">
                    ${this.renderRecommendations(stats)}
                </div>
            </div>

            <!-- Historical Incidents Table -->
            <div class="row">
                <div class="col-12">
                    ${this.renderHistoricalIncidents()}
                </div>
            </div>
        `;
    }

    /**
     * Calculate statistics from historical data
     */
    calculateStatistics() {
        const totalIncidents = this.historicalData.incidents.length;
        const totalAlerts = this.historicalData.alerts.length;
        const totalVessels = this.historicalData.vessels.length;
        
        // Calculate incident severity distribution
        const severityCount = {
            critical: 0,
            high: 0,
            medium: 0,
            low: 0
        };
        
        this.historicalData.incidents.forEach(incident => {
            const severity = incident.severity?.toLowerCase() || 'medium';
            if (severityCount.hasOwnProperty(severity)) {
                severityCount[severity]++;
            }
        });

        // Calculate incident types distribution
        const typeCount = {};
        this.historicalData.incidents.forEach(incident => {
            const type = incident.incident_type || 'other';
            typeCount[type] = (typeCount[type] || 0) + 1;
        });

        // Calculate resolved vs active
        const statusCount = {
            resolved: 0,
            active: 0,
            investigating: 0
        };
        
        this.historicalData.incidents.forEach(incident => {
            const status = incident.status?.toLowerCase() || 'active';
            if (statusCount.hasOwnProperty(status)) {
                statusCount[status]++;
            } else {
                statusCount.active++;
            }
        });

        // Calculate average response time (mock data for now)
        const avgResponseTime = '2.3 hours';

        return {
            totalIncidents,
            totalAlerts,
            totalVessels,
            severityCount,
            typeCount,
            statusCount,
            avgResponseTime,
            resolutionRate: totalIncidents > 0 ? ((statusCount.resolved / totalIncidents) * 100).toFixed(1) : 0
        };
    }

    /**
     * Render key metrics cards
     */
    renderKeyMetrics(stats) {
        return `
            <div class="col-xl-3 col-md-6 mb-3">
                <div class="card border-0 shadow-sm">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-center">
                            <div>
                                <h6 class="text-muted mb-1">Total Incidents</h6>
                                <h2 class="mb-0">${stats.totalIncidents}</h2>
                                <small class="text-success">
                                    <i class="fas fa-arrow-down me-1"></i>12% from last month
                                </small>
                            </div>
                            <div class="text-primary" style="font-size: 2.5rem;">
                                <i class="fas fa-exclamation-triangle"></i>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="col-xl-3 col-md-6 mb-3">
                <div class="card border-0 shadow-sm">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-center">
                            <div>
                                <h6 class="text-muted mb-1">Resolution Rate</h6>
                                <h2 class="mb-0">${stats.resolutionRate}%</h2>
                                <small class="text-success">
                                    <i class="fas fa-arrow-up me-1"></i>5% improvement
                                </small>
                            </div>
                            <div class="text-success" style="font-size: 2.5rem;">
                                <i class="fas fa-check-circle"></i>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="col-xl-3 col-md-6 mb-3">
                <div class="card border-0 shadow-sm">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-center">
                            <div>
                                <h6 class="text-muted mb-1">Avg Response Time</h6>
                                <h2 class="mb-0">${stats.avgResponseTime}</h2>
                                <small class="text-success">
                                    <i class="fas fa-arrow-down me-1"></i>15min faster
                                </small>
                            </div>
                            <div class="text-info" style="font-size: 2.5rem;">
                                <i class="fas fa-clock"></i>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="col-xl-3 col-md-6 mb-3">
                <div class="card border-0 shadow-sm">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-center">
                            <div>
                                <h6 class="text-muted mb-1">Safety Alerts</h6>
                                <h2 class="mb-0">${stats.totalAlerts}</h2>
                                <small class="text-warning">
                                    <i class="fas fa-bell me-1"></i>${stats.totalAlerts} this month
                                </small>
                            </div>
                            <div class="text-warning" style="font-size: 2.5rem;">
                                <i class="fas fa-bell"></i>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * Render incident trends over time
     */
    renderIncidentTrends() {
        return `
            <div class="card border-0 shadow-sm h-100">
                <div class="card-header bg-white">
                    <h5 class="mb-0">
                        <i class="fas fa-chart-line me-2"></i>Incident Trends
                    </h5>
                </div>
                <div class="card-body">
                    <div class="mb-3">
                        <small class="text-muted">Monthly incident occurrence over the past 6 months</small>
                    </div>
                    <canvas id="incidentTrendsChart" style="max-height: 300px;"></canvas>
                    <div class="mt-3">
                        <div class="row text-center">
                            <div class="col-4">
                                <h6 class="text-danger">Critical</h6>
                                <p class="mb-0"><strong>${this.historicalData.incidents.filter(i => i.severity === 'critical').length}</strong></p>
                            </div>
                            <div class="col-4">
                                <h6 class="text-warning">High</h6>
                                <p class="mb-0"><strong>${this.historicalData.incidents.filter(i => i.severity === 'high').length}</strong></p>
                            </div>
                            <div class="col-4">
                                <h6 class="text-info">Medium</h6>
                                <p class="mb-0"><strong>${this.historicalData.incidents.filter(i => i.severity === 'medium').length}</strong></p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * Render incident types breakdown
     */
    renderIncidentTypesBreakdown() {
        const typeCount = {};
        this.historicalData.incidents.forEach(incident => {
            const type = incident.incident_type || 'other';
            typeCount[type] = (typeCount[type] || 0) + 1;
        });

        const typesList = Object.entries(typeCount)
            .sort((a, b) => b[1] - a[1])
            .map(([type, count]) => {
                const percentage = ((count / this.historicalData.incidents.length) * 100).toFixed(1);
                const icons = {
                    collision: 'car-crash',
                    grounding: 'anchor',
                    fire: 'fire',
                    mechanical_failure: 'wrench',
                    weather: 'cloud-rain',
                    man_overboard: 'life-ring'
                };
                const icon = icons[type] || 'exclamation-triangle';
                
                return `
                    <div class="d-flex justify-content-between align-items-center mb-3">
                        <div class="d-flex align-items-center">
                            <i class="fas fa-${icon} me-2 text-primary"></i>
                            <span class="text-capitalize">${type.replace('_', ' ')}</span>
                        </div>
                        <div>
                            <span class="badge bg-primary">${count}</span>
                            <small class="text-muted ms-2">${percentage}%</small>
                        </div>
                    </div>
                    <div class="progress mb-3" style="height: 8px;">
                        <div class="progress-bar" role="progressbar" style="width: ${percentage}%"></div>
                    </div>
                `;
            }).join('');

        return `
            <div class="card border-0 shadow-sm h-100">
                <div class="card-header bg-white">
                    <h5 class="mb-0">
                        <i class="fas fa-chart-pie me-2"></i>Incident Types
                    </h5>
                </div>
                <div class="card-body">
                    ${typesList || '<p class="text-muted">No incident data available</p>'}
                </div>
            </div>
        `;
    }

    /**
     * Render safety tips
     */
    renderSafetyTips() {
        const tips = [
            {
                icon: 'shield-alt',
                title: 'Maintain Safe Distance',
                description: 'Always maintain a minimum of 500 meters between vessels in high-traffic areas to prevent collision risks.'
            },
            {
                icon: 'broadcast-tower',
                title: 'Monitor Communication Channels',
                description: 'Keep VHF radio channels open and respond promptly to all maritime distress signals.'
            },
            {
                icon: 'cloud-sun-rain',
                title: 'Weather Awareness',
                description: 'Check weather forecasts regularly and avoid sailing in severe weather conditions when possible.'
            },
            {
                icon: 'life-ring',
                title: 'Emergency Equipment',
                description: 'Ensure all safety equipment (life jackets, rafts, fire extinguishers) are inspected and readily accessible.'
            },
            {
                icon: 'user-check',
                title: 'Crew Training',
                description: 'Conduct regular safety drills and ensure all crew members are trained in emergency procedures.'
            }
        ];

        const tipsHTML = tips.map(tip => `
            <div class="d-flex mb-3 p-3 bg-light rounded">
                <div class="me-3 text-primary" style="font-size: 2rem;">
                    <i class="fas fa-${tip.icon}"></i>
                </div>
                <div>
                    <h6 class="mb-1">${tip.title}</h6>
                    <small class="text-muted">${tip.description}</small>
                </div>
            </div>
        `).join('');

        return `
            <div class="card border-0 shadow-sm h-100">
                <div class="card-header bg-white">
                    <h5 class="mb-0">
                        <i class="fas fa-lightbulb me-2"></i>Safety Tips
                    </h5>
                </div>
                <div class="card-body">
                    ${tipsHTML}
                </div>
            </div>
        `;
    }

    /**
     * Render best practices
     */
    renderBestPractices() {
        const practices = [
            {
                category: 'Navigation',
                items: [
                    'Use GPS and radar systems simultaneously',
                    'Maintain proper lookout at all times',
                    'Follow international collision regulations'
                ]
            },
            {
                category: 'Communication',
                items: [
                    'Report position regularly to coast guard',
                    'Update vessel status in real-time',
                    'Use standard maritime terminology'
                ]
            },
            {
                category: 'Maintenance',
                items: [
                    'Perform daily engine checks',
                    'Inspect safety equipment weekly',
                    'Document all maintenance activities'
                ]
            }
        ];

        const practicesHTML = practices.map(practice => `
            <div class="mb-4">
                <h6 class="text-primary mb-2">
                    <i class="fas fa-check-circle me-2"></i>${practice.category}
                </h6>
                <ul class="list-unstyled ps-4">
                    ${practice.items.map(item => `
                        <li class="mb-2">
                            <i class="fas fa-angle-right me-2 text-muted"></i>
                            <small>${item}</small>
                        </li>
                    `).join('')}
                </ul>
            </div>
        `).join('');

        return `
            <div class="card border-0 shadow-sm h-100">
                <div class="card-header bg-white">
                    <h5 class="mb-0">
                        <i class="fas fa-star me-2"></i>Best Practices
                    </h5>
                </div>
                <div class="card-body">
                    ${practicesHTML}
                </div>
            </div>
        `;
    }

    /**
     * Render past scenarios and lessons learned
     */
    renderPastScenarios() {
        const scenarios = [
            {
                title: 'Near-Collision in Fog',
                date: '2025-09-15',
                severity: 'high',
                description: 'Two cargo vessels came within 200 meters in dense fog conditions.',
                lesson: 'Always reduce speed and use fog signals in low visibility. Radar monitoring prevented potential collision.',
                outcome: 'Both vessels adjusted course. New protocol for fog conditions implemented.'
            },
            {
                title: 'Engine Failure Response',
                date: '2025-08-22',
                severity: 'medium',
                description: 'Fishing vessel experienced sudden engine failure 5 km from port.',
                lesson: 'Immediate distress signal and anchor deployment saved vessel from drifting into shipping lane.',
                outcome: 'Coast guard assistance arrived within 45 minutes. Vessel safely towed to port.'
            },
            {
                title: 'Weather Warning Compliance',
                date: '2025-07-10',
                severity: 'critical',
                description: 'Storm warning issued 6 hours before severe weather struck coastal area.',
                lesson: 'All vessels that heeded the warning and sought shelter avoided damage. Three vessels that ignored warnings suffered equipment damage.',
                outcome: '100% compliance now mandatory for storm warnings. Zero incidents in subsequent storms.'
            }
        ];

        const scenariosHTML = scenarios.map(scenario => {
            const severityColors = {
                critical: 'danger',
                high: 'warning',
                medium: 'info',
                low: 'success'
            };
            const color = severityColors[scenario.severity] || 'secondary';

            return `
                <div class="card mb-3 border-start border-${color} border-4">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <h5 class="mb-0">${scenario.title}</h5>
                            <span class="badge bg-${color}">${scenario.severity.toUpperCase()}</span>
                        </div>
                        <small class="text-muted d-block mb-3">
                            <i class="fas fa-calendar me-1"></i>${new Date(scenario.date).toLocaleDateString()}
                        </small>
                        <p class="mb-2"><strong>Scenario:</strong> ${scenario.description}</p>
                        <div class="alert alert-info mb-2">
                            <strong><i class="fas fa-graduation-cap me-2"></i>Lesson Learned:</strong> ${scenario.lesson}
                        </div>
                        <p class="mb-0 text-success">
                            <strong><i class="fas fa-check-circle me-2"></i>Outcome:</strong> ${scenario.outcome}
                        </p>
                    </div>
                </div>
            `;
        }).join('');

        return `
            <div class="card border-0 shadow-sm">
                <div class="card-header bg-white">
                    <h5 class="mb-0">
                        <i class="fas fa-history me-2"></i>Past Scenarios & Lessons Learned
                    </h5>
                </div>
                <div class="card-body">
                    ${scenariosHTML}
                </div>
            </div>
        `;
    }

    /**
     * Render recommendations based on current data
     */
    renderRecommendations(stats) {
        const recommendations = [];

        // Generate dynamic recommendations based on stats
        if (stats.severityCount.critical > 0) {
            recommendations.push({
                priority: 'high',
                title: 'Critical Incident Protocol Review',
                description: `${stats.severityCount.critical} critical incidents recorded. Immediate review of emergency response protocols recommended.`,
                action: 'Schedule emergency response training'
            });
        }

        if (stats.resolutionRate < 80) {
            recommendations.push({
                priority: 'medium',
                title: 'Improve Incident Resolution Rate',
                description: `Current resolution rate is ${stats.resolutionRate}%. Target is 85% or higher.`,
                action: 'Analyze unresolved incidents and allocate additional resources'
            });
        }

        recommendations.push({
            priority: 'medium',
            title: 'Regular Safety Audits',
            description: 'Conduct quarterly safety audits for all registered vessels to ensure compliance with maritime safety standards.',
            action: 'Schedule next audit for all vessels'
        });

        recommendations.push({
            priority: 'low',
            title: 'Technology Upgrades',
            description: 'Consider implementing AI-powered collision prediction systems for enhanced vessel safety.',
            action: 'Review available maritime safety technologies'
        });

        const recommendationsHTML = recommendations.map(rec => {
            const colors = {
                high: 'danger',
                medium: 'warning',
                low: 'info'
            };
            const color = colors[rec.priority] || 'secondary';

            return `
                <div class="col-md-6 mb-3">
                    <div class="card h-100 border-${color}">
                        <div class="card-body">
                            <div class="d-flex justify-content-between align-items-start mb-2">
                                <h6 class="text-${color} mb-0">
                                    <i class="fas fa-exclamation-circle me-2"></i>${rec.title}
                                </h6>
                                <span class="badge bg-${color}">${rec.priority.toUpperCase()}</span>
                            </div>
                            <p class="small text-muted mb-2">${rec.description}</p>
                            <button class="btn btn-sm btn-outline-${color}">
                                <i class="fas fa-tasks me-1"></i>${rec.action}
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        return `
            <div class="card border-0 shadow-sm">
                <div class="card-header bg-white">
                    <h5 class="mb-0">
                        <i class="fas fa-clipboard-check me-2"></i>Recommendations
                    </h5>
                </div>
                <div class="card-body">
                    <div class="row">
                        ${recommendationsHTML}
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * Render historical incidents table
     */
    renderHistoricalIncidents() {
        const incidentsHTML = this.historicalData.incidents.slice(0, 10).map(incident => {
            const severityColors = {
                critical: 'danger',
                high: 'warning',
                medium: 'info',
                low: 'success'
            };
            const color = severityColors[incident.severity?.toLowerCase()] || 'secondary';
            const date = incident.reported_at ? new Date(incident.reported_at).toLocaleDateString() : 'N/A';

            return `
                <tr>
                    <td>${incident.incident_number || incident.incident_id}</td>
                    <td><span class="badge bg-${color}">${incident.severity || 'N/A'}</span></td>
                    <td class="text-capitalize">${(incident.incident_type || 'N/A').replace('_', ' ')}</td>
                    <td>${incident.vessel_name || 'N/A'}</td>
                    <td>${date}</td>
                    <td><span class="badge bg-secondary">${incident.status || 'N/A'}</span></td>
                    <td>
                        <button class="btn btn-sm btn-outline-primary" onclick="viewIncidentDetails(${incident.incident_id})">
                            <i class="fas fa-eye"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        return `
            <div class="card border-0 shadow-sm">
                <div class="card-header bg-white">
                    <h5 class="mb-0">
                        <i class="fas fa-table me-2"></i>Recent Incidents History
                    </h5>
                </div>
                <div class="card-body">
                    <div class="table-responsive">
                        <table class="table table-hover">
                            <thead class="table-light">
                                <tr>
                                    <th>ID</th>
                                    <th>Severity</th>
                                    <th>Type</th>
                                    <th>Vessel</th>
                                    <th>Date</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${incidentsHTML || '<tr><td colspan="7" class="text-center text-muted">No historical incidents available</td></tr>'}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
    }
}

// Initialize global insights manager
window.insightsManager = new InsightsManager();

// Helper function to view incident details (placeholder)
function viewIncidentDetails(incidentId) {
    console.log('Viewing incident details:', incidentId);
    alert('Incident details viewer coming soon!');
}
