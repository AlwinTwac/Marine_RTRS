// Debug script for map issues
console.log('=== MERS Map Debug Script ===');

// Check if Leaflet is loaded
if (typeof L !== 'undefined') {
    console.log('✓ Leaflet is loaded, version:', L.version);
} else {
    console.error('✗ Leaflet is not loaded');
}

// Check if CONFIG is loaded
if (typeof CONFIG !== 'undefined') {
    console.log('✓ CONFIG is loaded');
    console.log('API Base URL:', CONFIG.API_BASE_URL);
    console.log('Map Default Center:', CONFIG.MAP_DEFAULT_CENTER);
} else {
    console.error('✗ CONFIG is not loaded');
}

// Check if map container exists
const mapContainer = document.getElementById('mapContainer');
if (mapContainer) {
    console.log('✓ Map container found');
    console.log('Container dimensions:', mapContainer.offsetWidth, 'x', mapContainer.offsetHeight);
} else {
    console.error('✗ Map container not found');
}

// Check if MapManager class exists
if (typeof MapManager !== 'undefined') {
    console.log('✓ MapManager class is available');
} else {
    console.error('✗ MapManager class is not available');
}

// Test API endpoint
async function testMapAPI() {
    try {
        console.log('Testing map API endpoint...');
        const response = await fetch(`${CONFIG.API_BASE_URL}/dashboard/map-data`);
        const data = await response.json();
        
        if (data.success) {
            console.log('✓ API endpoint working');
            console.log('Vessels found:', data.data?.vessels?.length || 0);
            if (data.data?.vessels?.length > 0) {
                console.log('Sample vessel:', data.data.vessels[0]);
            }
        } else {
            console.error('✗ API returned error:', data.message);
        }
    } catch (error) {
        console.error('✗ API test failed:', error);
    }
}

// Run tests
if (typeof CONFIG !== 'undefined') {
    testMapAPI();
}

// Add this script to your page with:
// <script src="debug-map.js"></script>
