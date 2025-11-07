# MERS Deployment Guide

This guide provides step-by-step instructions for deploying the Maritime Emergency Response System (MERS) in both development and production environments.

## Prerequisites

### System Requirements
- **Operating System**: Linux (Ubuntu 20.04+ recommended), Windows 10/11, or macOS
- **RAM**: Minimum 8GB, Recommended 16GB+
- **Storage**: Minimum 50GB free space
- **CPU**: 4+ cores recommended
- **Network**: Stable internet connection for external API integrations

### Required Software
- Docker 20.10+
- Docker Compose 2.0+
- Git
- OpenSSL (for SSL certificate generation)

## Quick Start (Development)

### 1. Clone and Setup
```bash
git clone <repository-url>
cd Marine_RTTS/Deployment
chmod +x scripts/*.sh
./scripts/setup-environment.sh
```

### 2. Configure Environment
```bash
cp .env.example .env
# Edit .env file with your configuration
nano .env
```

### 3. Start Services
```bash
docker-compose up -d
```

### 4. Verify Installation
- Web Interface: http://localhost:8000
- API Health: http://localhost:8000/api/v1/health
- Grafana: http://localhost:3000 (admin/admin)
- Prometheus: http://localhost:9090

## Production Deployment

### 1. Environment Preparation
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

### 2. Security Configuration
```bash
# Generate strong passwords
openssl rand -base64 32  # For JWT_SECRET
openssl rand -base64 16  # For database passwords

# Generate SSL certificates (for production, use Let's Encrypt or CA-signed certificates)
./scripts/generate-ssl.sh
```

### 3. Production Environment Variables
Edit `.env` file with production values:
```bash
# Security
APP_ENV=production
APP_DEBUG=false
JWT_SECRET=<your-strong-jwt-secret>

# Database
MYSQL_ROOT_PASSWORD=<strong-root-password>
MYSQL_PASSWORD=<strong-user-password>

# External APIs
AIS_API_KEY=<your-ais-api-key>
TWILIO_SID=<your-twilio-sid>
TWILIO_TOKEN=<your-twilio-token>
PUSHER_APP_ID=<your-pusher-app-id>
PUSHER_KEY=<your-pusher-key>
PUSHER_SECRET=<your-pusher-secret>

# Email
MAIL_HOST=<your-smtp-host>
MAIL_USERNAME=<your-email>
MAIL_PASSWORD=<your-email-password>

# Domain
CORS_ALLOWED_ORIGINS=https://your-domain.com
```

### 4. Deploy Services
```bash
# Start all services
docker-compose -f docker-compose.yml up -d

# Check service status
docker-compose ps

# View logs
docker-compose logs -f
```

## Service Architecture

### Core Services
- **MySQL**: Primary database (Port 3306)
- **Redis**: Caching and sessions (Port 6379)
- **Web Backend**: PHP API (Port 80/443)
- **Java Services**: Microservices (Port 8080/8081)
- **Nginx**: Reverse proxy (Port 8000/8443)

### Monitoring Stack
- **Prometheus**: Metrics collection (Port 9090)
- **Grafana**: Dashboards (Port 3000)
- **Elasticsearch**: Log aggregation (Port 9200)
- **Kibana**: Log visualization (Port 5601)

### Utility Services
- **Node Exporter**: System metrics (Port 9100)
- **Backup**: Automated database backups

## Configuration Management

### Database Initialization
The database schema is automatically initialized from `Database/mers_schema.sql` on first startup.

### SSL/TLS Configuration
- Development: Self-signed certificates (generated automatically)
- Production: Use Let's Encrypt or CA-signed certificates
- Place certificates in `ssl/` directory as `mers.crt` and `mers.key`

### Backup Configuration
- Automated daily backups at 2 AM
- Retention: 30 days (configurable)
- Location: `backup/` directory
- Manual backup: `docker-compose exec backup /backup.sh`

## Monitoring and Maintenance

### Health Checks
```bash
# Check all services
docker-compose ps

# Check specific service logs
docker-compose logs web-backend
docker-compose logs java-services

# Check system resources
docker stats
```

### Backup and Restore
```bash
# Manual backup
docker-compose exec backup /backup.sh

# Restore from backup
docker-compose exec backup /restore.sh <backup-file>
```

### Updates and Maintenance
```bash
# Update images
docker-compose pull

# Restart services
docker-compose restart

# Update configuration
docker-compose down
# Edit configuration files
docker-compose up -d
```

## Troubleshooting

### Common Issues

#### Services Not Starting
```bash
# Check Docker daemon
sudo systemctl status docker

# Check logs
docker-compose logs <service-name>

# Check disk space
df -h

# Check memory usage
free -h
```

#### Database Connection Issues
```bash
# Check MySQL service
docker-compose logs mysql

# Test connection
docker-compose exec mysql mysql -u root -p

# Reset database (WARNING: Data loss)
docker-compose down -v
docker-compose up -d
```

#### SSL Certificate Issues
```bash
# Regenerate certificates
./scripts/generate-ssl.sh

# Check certificate validity
openssl x509 -in ssl/mers.crt -text -noout
```

### Performance Optimization

#### Database Optimization
- Increase `innodb_buffer_pool_size` for large datasets
- Enable query caching
- Regular database maintenance

#### Application Optimization
- Enable Redis caching
- Configure proper connection pooling
- Monitor memory usage

#### Network Optimization
- Use CDN for static assets
- Enable gzip compression
- Configure proper caching headers

## Security Considerations

### Network Security
- Use firewall to restrict access
- Enable fail2ban for brute force protection
- Regular security updates

### Application Security
- Strong passwords and JWT secrets
- Regular dependency updates
- Input validation and sanitization
- Rate limiting enabled

### Data Security
- Encrypted database connections
- Regular backups with encryption
- Audit logging enabled

## Support and Maintenance

### Log Locations
- Application logs: `logs/` directory
- Container logs: `docker-compose logs`
- System logs: `/var/log/`

### Monitoring Dashboards
- System metrics: Grafana (http://localhost:3000)
- Application metrics: Prometheus (http://localhost:9090)
- Log analysis: Kibana (http://localhost:5601)

### Backup Strategy
- Daily automated backups
- Weekly full system backups
- Monthly backup verification
- Offsite backup storage recommended

## Scaling Considerations

### Horizontal Scaling
- Load balancer configuration
- Database read replicas
- Redis clustering
- Container orchestration (Kubernetes)

### Vertical Scaling
- Increase container resources
- Database optimization
- Cache optimization
- CDN implementation

For additional support, refer to the component-specific documentation in each service directory.
