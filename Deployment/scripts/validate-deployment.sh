#!/bin/bash

# MERS Deployment Validation Script
# This script validates that all components are properly configured

set -e

echo "=== MERS Deployment Validation ==="
echo ""

VALIDATION_PASSED=true
WARNINGS=0
ERRORS=0

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print status
print_status() {
    local status=$1
    local message=$2
    
    case $status in
        "PASS")
            echo -e "${GREEN}✓${NC} $message"
            ;;
        "WARN")
            echo -e "${YELLOW}⚠${NC} $message"
            ((WARNINGS++))
            ;;
        "FAIL")
            echo -e "${RED}✗${NC} $message"
            ((ERRORS++))
            VALIDATION_PASSED=false
            ;;
    esac
}

# Check Docker installation
echo "1. Checking Docker Installation..."
if command -v docker &> /dev/null; then
    DOCKER_VERSION=$(docker --version | cut -d' ' -f3 | cut -d',' -f1)
    print_status "PASS" "Docker installed (version $DOCKER_VERSION)"
else
    print_status "FAIL" "Docker is not installed"
fi

if command -v docker-compose &> /dev/null; then
    COMPOSE_VERSION=$(docker-compose --version | cut -d' ' -f3 | cut -d',' -f1)
    print_status "PASS" "Docker Compose installed (version $COMPOSE_VERSION)"
else
    print_status "FAIL" "Docker Compose is not installed"
fi

echo ""

# Check required files
echo "2. Checking Required Files..."

# Dockerfiles
if [ -f "../Web_Backend/Dockerfile" ]; then
    print_status "PASS" "Web Backend Dockerfile exists"
else
    print_status "FAIL" "Web Backend Dockerfile missing"
fi

if [ -f "../Java_Services/Dockerfile" ]; then
    print_status "PASS" "Java Services Dockerfile exists"
else
    print_status "FAIL" "Java Services Dockerfile missing"
fi

# Nginx configuration
if [ -f "nginx/nginx.conf" ]; then
    print_status "PASS" "Nginx main configuration exists"
else
    print_status "FAIL" "Nginx main configuration missing"
fi

if [ -f "nginx/conf.d/mers.conf" ]; then
    print_status "PASS" "MERS Nginx configuration exists"
else
    print_status "FAIL" "MERS Nginx configuration missing"
fi

# Docker Compose
if [ -f "docker-compose.yml" ]; then
    print_status "PASS" "Docker Compose file exists"
else
    print_status "FAIL" "Docker Compose file missing"
fi

# Database schema
if [ -f "../Database/mers_schema.sql" ]; then
    print_status "PASS" "Database schema exists"
else
    print_status "FAIL" "Database schema missing"
fi

echo ""

# Check environment configuration
echo "3. Checking Environment Configuration..."

if [ -f ".env" ]; then
    print_status "PASS" "Environment file exists"
    
    # Check critical environment variables
    source .env
    
    if [ -n "$MYSQL_ROOT_PASSWORD" ] && [ "$MYSQL_ROOT_PASSWORD" != "mers_root_password" ]; then
        print_status "PASS" "MySQL root password configured"
    else
        print_status "WARN" "MySQL root password should be changed from default"
    fi
    
    if [ -n "$JWT_SECRET" ] && [ ${#JWT_SECRET} -ge 32 ]; then
        print_status "PASS" "JWT secret properly configured"
    else
        print_status "WARN" "JWT secret should be at least 32 characters"
    fi
    
    if [ -n "$AIS_API_KEY" ] && [ "$AIS_API_KEY" != "your-ais-api-key" ]; then
        print_status "PASS" "AIS API key configured"
    else
        print_status "WARN" "AIS API key not configured (external vessel tracking will not work)"
    fi
    
else
    print_status "FAIL" "Environment file missing - copy .env.example to .env"
fi

echo ""

# Check SSL certificates
echo "4. Checking SSL Configuration..."

if [ -f "ssl/mers.crt" ] && [ -f "ssl/mers.key" ]; then
    print_status "PASS" "SSL certificates exist"
    
    # Check certificate validity
    if openssl x509 -in ssl/mers.crt -noout -checkend 86400 &> /dev/null; then
        print_status "PASS" "SSL certificate is valid"
    else
        print_status "WARN" "SSL certificate expires within 24 hours"
    fi
else
    print_status "WARN" "SSL certificates missing - HTTPS will not work"
fi

echo ""

# Check monitoring configuration
echo "5. Checking Monitoring Configuration..."

if [ -f "prometheus/prometheus.yml" ]; then
    print_status "PASS" "Prometheus configuration exists"
else
    print_status "FAIL" "Prometheus configuration missing"
fi

if [ -f "grafana/provisioning/datasources/prometheus.yml" ]; then
    print_status "PASS" "Grafana datasource configuration exists"
else
    print_status "FAIL" "Grafana datasource configuration missing"
fi

echo ""

# Check backup scripts
echo "6. Checking Backup Configuration..."

if [ -f "scripts/backup.sh" ]; then
    print_status "PASS" "Backup script exists"
    if [ -x "scripts/backup.sh" ]; then
        print_status "PASS" "Backup script is executable"
    else
        print_status "WARN" "Backup script is not executable"
    fi
else
    print_status "FAIL" "Backup script missing"
fi

if [ -f "scripts/restore.sh" ]; then
    print_status "PASS" "Restore script exists"
    if [ -x "scripts/restore.sh" ]; then
        print_status "PASS" "Restore script is executable"
    else
        print_status "WARN" "Restore script is not executable"
    fi
else
    print_status "FAIL" "Restore script missing"
fi

echo ""

# Check application code
echo "7. Checking Application Code..."

# Web Backend
if [ -d "../Web_Backend/src/Controllers" ]; then
    CONTROLLER_COUNT=$(find ../Web_Backend/src/Controllers -name "*.php" | wc -l)
    if [ $CONTROLLER_COUNT -gt 0 ]; then
        print_status "PASS" "Web Backend controllers exist ($CONTROLLER_COUNT files)"
    else
        print_status "FAIL" "No Web Backend controllers found"
    fi
else
    print_status "FAIL" "Web Backend controllers directory missing"
fi

# Repositories
if [ -d "../Web_Backend/src/Repositories" ]; then
    REPO_COUNT=$(find ../Web_Backend/src/Repositories -name "*.php" | wc -l)
    if [ $REPO_COUNT -gt 0 ]; then
        print_status "PASS" "Web Backend repositories exist ($REPO_COUNT files)"
    else
        print_status "FAIL" "No Web Backend repositories found"
    fi
else
    print_status "FAIL" "Web Backend repositories directory missing"
fi

# Java Services
if [ -f "../Java_Services/src/main/java/com/mers/MersApplication.java" ]; then
    print_status "PASS" "Java Services main application exists"
else
    print_status "FAIL" "Java Services main application missing"
fi

if [ -f "../Java_Services/src/main/resources/application.yml" ]; then
    print_status "PASS" "Java Services configuration exists"
else
    print_status "FAIL" "Java Services configuration missing"
fi

# Web Interface
if [ -f "../Web_Interface/index.html" ]; then
    print_status "PASS" "Web Interface exists"
else
    print_status "FAIL" "Web Interface missing"
fi

echo ""

# Docker validation
echo "8. Validating Docker Configuration..."

if docker info &> /dev/null; then
    print_status "PASS" "Docker daemon is running"
    
    # Check if we can build images
    if docker-compose config &> /dev/null; then
        print_status "PASS" "Docker Compose configuration is valid"
    else
        print_status "FAIL" "Docker Compose configuration has errors"
    fi
else
    print_status "FAIL" "Docker daemon is not running"
fi

echo ""

# Final summary
echo "=== Validation Summary ==="
echo ""

if [ $VALIDATION_PASSED = true ]; then
    echo -e "${GREEN}✓ Validation PASSED${NC}"
    echo "Your MERS deployment is ready!"
    echo ""
    echo "Next steps:"
    echo "1. Start services: docker-compose up -d"
    echo "2. Check status: docker-compose ps"
    echo "3. Access web interface: http://localhost:8000"
else
    echo -e "${RED}✗ Validation FAILED${NC}"
    echo "Please fix the errors above before deploying."
fi

if [ $WARNINGS -gt 0 ]; then
    echo -e "${YELLOW}⚠ $WARNINGS warning(s) found${NC}"
    echo "Consider addressing warnings for optimal security and functionality."
fi

if [ $ERRORS -gt 0 ]; then
    echo -e "${RED}✗ $ERRORS error(s) found${NC}"
fi

echo ""
echo "For detailed deployment instructions, see DEPLOYMENT_GUIDE.md"

exit $([ $VALIDATION_PASSED = true ] && echo 0 || echo 1)
