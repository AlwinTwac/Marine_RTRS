# Maritime Emergency Response System - Deployment Guide

## Overview

This deployment guide provides instructions for setting up the complete MERS (Maritime Emergency Response System) using Docker containers for production and development environments.

## Architecture

The MERS system consists of the following components:

- **MySQL Database**: Primary data storage for vessels, incidents, alerts, and communications
- **Redis Cache**: Session storage and real-time data caching
- **PHP Web Backend**: REST API services and data management
- **Java Microservices**: Real-time tracking, notifications, and AIS integration
- **Web Interface**: Modern responsive web application
- **Nginx**: Reverse proxy and static file serving
- **Elasticsearch**: Log aggregation and search
- **Kibana**: Log visualization and analysis
- **Prometheus**: System monitoring and metrics
- **Grafana**: Monitoring dashboards

## Prerequisites

- Docker Engine 20.10+
- Docker Compose 2.0+
- At least 8GB RAM
- At least 20GB free disk space
- Network access for external API integrations (AIS, SMS, etc.)

## Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd Marine_RTTS/Deployment
```

### 2. Configure Environment Variables

Copy the example environment file and customize it:

```bash
cp .env.example .env
```

Edit the `.env` file with your specific configuration:

```bash
# Database Configuration
MYSQL_ROOT_PASSWORD=your_secure_root_password
MYSQL_DATABASE=mers_db
MYSQL_USER=mers_user
MYSQL_PASSWORD=your_secure_password

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production

# External API Keys
AIS_API_KEY=your_ais_api_key
TWILIO_SID=your_twilio_sid
TWILIO_TOKEN=your_twilio_token
PUSHER_APP_ID=your_pusher_app_id
PUSHER_KEY=your_pusher_key
PUSHER_SECRET=your_pusher_secret

# Monitoring
GRAFANA_PASSWORD=your_grafana_password

# Application Settings
APP_ENV=production
APP_DEBUG=false
SPRING_PROFILES=production
```

### 3. Start the System

```bash
# Start all services
docker-compose up -d

# Check service status
docker-compose ps

# View logs
docker-compose logs -f
```

### 4. Initialize the Database

The database will be automatically initialized with the schema on first startup. You can verify by checking the logs:

```bash
docker-compose logs mysql
```

### 5. Access the Applications

- **Web Interface**: http://localhost:8000
- **API Documentation**: http://localhost:8000/api/v1/docs
- **Grafana Monitoring**: http://localhost:3000 (admin/your_grafana_password)
- **Kibana Logs**: http://localhost:5601
- **Prometheus Metrics**: http://localhost:9090

## Configuration

### SSL/TLS Configuration

For production deployment, configure SSL certificates:

1. Place your SSL certificates in `./ssl/`:
   - `cert.pem` - SSL certificate
   - `key.pem` - Private key
   - `ca.pem` - Certificate authority (optional)

2. Update nginx configuration in `./nginx/conf.d/default.conf`

### External Integrations

#### AIS Integration

Configure AIS (Automatic Identification System) integration:

```bash
# Set your AIS API key in .env
AIS_API_KEY=your_ais_api_key
```

#### SMS Notifications (Twilio)

Configure SMS notifications:

```bash
TWILIO_SID=your_twilio_sid
TWILIO_TOKEN=your_twilio_token
TWILIO_FROM=+1234567890
```

#### Push Notifications (Pusher)

Configure real-time push notifications:

```bash
PUSHER_APP_ID=your_pusher_app_id
PUSHER_KEY=your_pusher_key
PUSHER_SECRET=your_pusher_secret
PUSHER_CLUSTER=mt1
```

### Email Configuration

Configure SMTP settings in the web backend environment:

```bash
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your-email@gmail.com
MAIL_PASSWORD=your-app-password
MAIL_ENCRYPTION=tls
```

## Scaling and Performance

### Horizontal Scaling

Scale individual services based on load:

```bash
# Scale Java microservices
docker-compose up -d --scale java-services=3

# Scale web backend
docker-compose up -d --scale web-backend=2
```

### Performance Tuning

#### MySQL Optimization

Edit `./mysql/my.cnf` for production workloads:

```ini
[mysqld]
innodb_buffer_pool_size = 2G
innodb_log_file_size = 256M
max_connections = 200
query_cache_size = 64M
```

#### Redis Configuration

Edit `./redis/redis.conf`:

```
maxmemory 1gb
maxmemory-policy allkeys-lru
save 900 1
save 300 10
save 60 10000
```

#### Java Services Tuning

Set JVM options in docker-compose.yml:

```yaml
java-services:
  environment:
    JAVA_OPTS: "-Xms2g -Xmx4g -XX:+UseG1GC"
```

## Monitoring and Logging

### Prometheus Metrics

The system exposes metrics for monitoring:

- Application metrics: http://localhost:8080/actuator/prometheus
- System metrics: http://localhost:9100/metrics
- Database metrics: Custom exporters available

### Grafana Dashboards

Pre-configured dashboards include:

- **System Overview**: CPU, memory, disk usage
- **Application Metrics**: Request rates, response times, errors
- **Maritime Operations**: Vessel counts, incident rates, alert statistics
- **Database Performance**: Query performance, connection pools

### Log Aggregation

Logs are centralized in Elasticsearch:

- Application logs from all services
- Access logs from Nginx
- System logs from containers
- Custom maritime event logs

Access logs through Kibana at http://localhost:5601

## Backup and Recovery

### Automated Backups

The system includes automated backup functionality:

```bash
# Manual backup
docker-compose run --rm backup

# Backup files are stored in backup_data volume
docker volume inspect deployment_backup_data
```

### Database Backup

Manual database backup:

```bash
# Create backup
docker-compose exec mysql mysqldump -u root -p mers_db > backup.sql

# Restore backup
docker-compose exec -i mysql mysql -u root -p mers_db < backup.sql
```

### Volume Backup

Backup Docker volumes:

```bash
# Backup all volumes
docker run --rm -v deployment_mysql_data:/data -v $(pwd):/backup alpine tar czf /backup/mysql_data.tar.gz -C /data .
```

## Security

### Network Security

- All services communicate through internal Docker network
- Only necessary ports are exposed to host
- Use firewall rules to restrict external access

### Application Security

- JWT tokens for API authentication
- Role-based access control
- Input validation and sanitization
- SQL injection protection
- XSS protection

### Database Security

- Separate database user with limited privileges
- Encrypted connections (SSL)
- Regular security updates

## Troubleshooting

### Common Issues

#### Service Won't Start

```bash
# Check service logs
docker-compose logs <service-name>

# Check service health
docker-compose ps
```

#### Database Connection Issues

```bash
# Test database connectivity
docker-compose exec web-backend ping mysql

# Check database logs
docker-compose logs mysql
```

#### Memory Issues

```bash
# Check memory usage
docker stats

# Increase memory limits in docker-compose.yml
```

### Health Checks

All services include health checks:

```bash
# Check all service health
docker-compose ps

# Manual health check
curl http://localhost:8000/api/v1/health
curl http://localhost:8080/actuator/health
```

### Log Analysis

Common log locations:

```bash
# Application logs
docker-compose logs web-backend
docker-compose logs java-services

# System logs
docker-compose logs nginx
docker-compose logs mysql
```

## Maintenance

### Updates

Update the system:

```bash
# Pull latest images
docker-compose pull

# Restart services with new images
docker-compose up -d
```

### Cleanup

Regular maintenance tasks:

```bash
# Remove unused containers
docker system prune

# Remove unused volumes (be careful!)
docker volume prune

# Remove unused images
docker image prune
```

### Database Maintenance

```bash
# Optimize database tables
docker-compose exec mysql mysqlcheck -u root -p --optimize mers_db

# Analyze tables
docker-compose exec mysql mysqlcheck -u root -p --analyze mers_db
```

## Development Environment

For development, use the development override:

```bash
# Start development environment
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d
```

Development features:

- Hot reload for code changes
- Debug ports exposed
- Development databases with sample data
- Relaxed security settings

## Support

For technical support:

1. Check the logs for error messages
2. Review the troubleshooting section
3. Check GitHub issues
4. Contact the development team

## License

Maritime Emergency Response System - Proprietary License
