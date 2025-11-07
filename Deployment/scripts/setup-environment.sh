#!/bin/bash

# MERS Environment Setup Script
# This script sets up the complete development/production environment

set -e

echo "=== Maritime Emergency Response System - Environment Setup ==="
echo ""

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "ERROR: Docker is not installed. Please install Docker first."
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "ERROR: Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

echo "✓ Docker and Docker Compose are installed"

# Create necessary directories
echo "Creating directory structure..."
mkdir -p ssl
mkdir -p logs
mkdir -p backup
mkdir -p prometheus/data
mkdir -p grafana/data

echo "✓ Directory structure created"

# Generate SSL certificates
echo "Generating SSL certificates..."
if [ ! -f "ssl/mers.crt" ] || [ ! -f "ssl/mers.key" ]; then
    ./scripts/generate-ssl.sh
else
    echo "✓ SSL certificates already exist"
fi

# Set up environment variables
echo "Setting up environment variables..."
if [ ! -f ".env" ]; then
    cp .env.example .env
    echo "✓ Environment file created from template"
    echo "⚠️  Please edit .env file with your specific configuration"
else
    echo "✓ Environment file already exists"
fi

# Set proper permissions
echo "Setting file permissions..."
chmod +x scripts/*.sh
chmod 600 ssl/mers.key 2>/dev/null || true
chmod 644 ssl/mers.crt 2>/dev/null || true

# Create Docker network if it doesn't exist
echo "Creating Docker network..."
docker network create mers-network 2>/dev/null || echo "✓ Docker network already exists"

# Pull Docker images
echo "Pulling Docker images..."
docker-compose pull

echo ""
echo "=== Setup Complete ==="
echo ""
echo "Next steps:"
echo "1. Edit the .env file with your configuration"
echo "2. Run 'docker-compose up -d' to start all services"
echo "3. Access the application at:"
echo "   - Web Interface: http://localhost:8000"
echo "   - API Documentation: http://localhost:8000/api/docs"
echo "   - Grafana Dashboard: http://localhost:3000 (admin/admin)"
echo "   - Prometheus: http://localhost:9090"
echo "   - Kibana: http://localhost:5601"
echo ""
echo "For SSL access, import ssl/mers.crt into your browser's trusted certificates."
echo ""
