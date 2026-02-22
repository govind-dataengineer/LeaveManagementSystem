# Deployment Guide - Leave Management System

## Table of Contents
1. [Local Deployment](#local-deployment)
2. [Server Deployment](#server-deployment)
3. [Docker Deployment](#docker-deployment)
4. [Production Checklist](#production-checklist)
5. [Troubleshooting](#troubleshooting)

## Local Deployment

### Mac/Linux

```bash
# Clone repository
cd LeaveManagementApplication

# Run setup script
chmod +x scripts/setup.sh
./scripts/setup.sh

# This will:
# 1. Install backend dependencies
# 2. Initialize database
# 3. Seed sample data
# 4. Install frontend dependencies

# Start backend (Terminal 1)
cd backend
npm run dev

# Start frontend (Terminal 2)
cd frontend
npm start

# Access at http://localhost:3000
```

### Windows

```bash
# Run setup script
scripts\setup.bat

# Start backend (Terminal 1)
cd backend
npm run dev

# Start frontend (Terminal 2)
cd frontend
npm start

# Access at http://localhost:3000
```

## Server Deployment

### Prerequisites
- Ubuntu 20.04 LTS or later
- Node.js 14+ and npm
- PostgreSQL 12+ (optional, for production)
- Nginx (web server)
- Certbot (for HTTPS)

### Step 1: Prepare Server

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_16.x | sudo -E bash -
sudo apt install -y nodejs

# Install PostgreSQL (optional)
sudo apt install -y postgresql postgresql-contrib

# Install Nginx
sudo apt install -y nginx

# Verify installations
node --version  # Should be v14+
npm --version
psql --version
nginx -v
```

### Step 2: Setup Application

```bash
# Create app directory
sudo mkdir -p /var/www/leave-management
sudo chown $USER:$USER /var/www/leave-management
cd /var/www/leave-management

# Clone application
git clone <repository-url> .

# Setup backend
cd backend
npm ci  # Use ci for reproducible builds
cp .env.example .env

# Edit .env for production
sudo nano .env
# Change:
# NODE_ENV=production
# PORT=5000
# JWT_SECRET=<generate-long-random-key>
# DATABASE_PATH=./database/leave_management.db
# CORS_ORIGIN=https://yourdomain.com

# Initialize database
npm run init-db
npm run seed-db

# Setup frontend
cd ../frontend
npm ci
cp .env.example .env

# Edit .env for production
sudo nano .env
# Change:
# REACT_APP_API_URL=https://yourdomain.com/api

# Build frontend
npm run build

cd /var/www/leave-management
```

### Step 3: Configure Nginx

```bash
# Create Nginx config
sudo nano /etc/nginx/sites-available/leave-management
```

Add configuration:
```nginx
upstream backend {
  server localhost:5000;
}

server {
  listen 80;
  server_name yourdomain.com www.yourdomain.com;
  
  # Redirect HTTP to HTTPS
  return 301 https://$server_name$request_uri;
}

server {
  listen 443 ssl http2;
  server_name yourdomain.com www.yourdomain.com;

  # SSL certificates (generate with Certbot)
  ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

  # Security headers
  add_header Strict-Transport-Security "max-age=31536000" always;
  add_header X-Frame-Options "SAMEORIGIN" always;
  add_header X-Content-Type-Options "nosniff" always;

  # Frontend
  location / {
    root /var/www/leave-management/frontend/build;
    try_files $uri /index.html;
    expires 1h;
    add_header Cache-Control "public, max-age=3600";
  }

  # API
  location /api {
    proxy_pass http://backend;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }

  # Static files caching
  location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
    expires 1d;
    add_header Cache-Control "public, immutable";
  }

  # Logging
  access_log /var/log/nginx/leave-management-access.log;
  error_log /var/log/nginx/leave-management-error.log;
}
```

Enable the site:
```bash
sudo ln -s /etc/nginx/sites-available/leave-management /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### Step 4: Setup SSL Certificate

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Get certificate
sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com

# Auto-renewal
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer
```

### Step 5: Create SystemD Services

Create backend service at `/etc/systemd/system/leave-backend.service`:
```ini
[Unit]
Description=Leave Management System Backend
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/leave-management/backend
Environment="NODE_ENV=production"
ExecStart=/usr/bin/npm start
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Enable and start:
```bash
sudo systemctl enable leave-backend
sudo systemctl start leave-backend
sudo systemctl status leave-backend
```

### Step 6: Backup Strategy

```bash
# Create backup script at /usr/local/bin/backup-leave-db
#!/bin/bash
BACKUP_DIR="/var/backups/leave-management"
mkdir -p $BACKUP_DIR
cp /var/www/leave-management/database/leave_management.db \
   $BACKUP_DIR/leave_management_$(date +%Y%m%d_%H%M%S).db
# Keep only last 30 days
find $BACKUP_DIR -mtime +30 -delete
```

Setup cron job:
```bash
# Backup daily at 2 AM
sudo crontab -e
0 2 * * * /usr/local/bin/backup-leave-db
```

## Docker Deployment

### Dockerfile

```dockerfile
# Backend
FROM node:16-alpine AS backend-build
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --only=production

# Frontend
FROM node:16-alpine AS frontend-build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend ./
RUN npm run build

# Production image
FROM node:16-alpine
WORKDIR /app

# Install SQLite
RUN apk add --no-cache sqlite

# Copy backend
COPY --from=backend-build /app/backend ./backend

# Copy frontend build
COPY --from=frontend-build /app/frontend/build ./backend/public

# Expose ports
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5000/health || exit 1

# Run backend (also serves frontend)
WORKDIR /app/backend
CMD ["npm", "start"]
```

### Docker Compose

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "80:5000"
    environment:
      - NODE_ENV=production
      - JWT_SECRET=${JWT_SECRET}
      - DATABASE_PATH=/data/leave_management.db
    volumes:
      - ./data:/data
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./ssl:/etc/nginx/ssl:ro
    depends_on:
      - app
    restart: unless-stopped
```

Deploy:
```bash
docker-compose up -d
```

## Production Checklist

### Security
- [ ] Change JWT_SECRET to random 32+ char value
- [ ] Change all default passwords
- [ ] Enable HTTPS with valid certificate
- [ ] Configure CORS_ORIGIN properly
- [ ] Use strong database password
- [ ] Disable directory listing
- [ ] Remove debug endpoints
- [ ] Add rate limiting
- [ ] Enable CSRF protection
- [ ] Sanitize all inputs

### Performance
- [ ] Enable database query caching
- [ ] Configure CDN for static files
- [ ] Setup cache headers (max-age)
- [ ] Enable gzip compression
- [ ] Use connection pooling
- [ ] Monitor database indexes
- [ ] Setup monitoring/alerts
- [ ] Configure log rotation
- [ ] Test with expected load

### Reliability
- [ ] Setup automated backups (daily)
- [ ] Test backup restore process
- [ ] Setup monitoring for uptime
- [ ] Create runbook for common issues
- [ ] Test failover procedures
- [ ] Setup health checks
- [ ] Document rollback procedure
- [ ] Plan for disaster recovery

### Compliance
- [ ] Enable audit logging
- [ ] Archive old logs
- [ ] Setup access controls
- [ ] Document data retention policy
- [ ] Setup compliance reporting
- [ ] Test GDPR data export
- [ ] Plan data deletion process

### Operations
- [ ] Setup alerting for errors
- [ ] Configure log aggregation
- [ ] Setup performance monitoring
- [ ] Document deployment steps
- [ ] Create admin runbook
- [ ] Train support team
- [ ] Setup incident response process

## Monitoring & Logging

### Application Logs

```bash
# Backend logs
tail -f /var/www/leave-management/backend/logs/app.log

# Nginx logs
tail -f /var/log/nginx/leave-management-error.log
tail -f /var/log/nginx/leave-management-access.log
```

### Database Maintenance

```bash
# Check database integrity
sqlite3 /var/www/leave-management/database/leave_management.db ".schema"

# Optimize database
sqlite3 /var/www/leave-management/database/leave_management.db "VACUUM;"

# Backup database
cp /var/www/leave-management/database/leave_management.db \
   /var/backups/leave_management_$(date +%Y%m%d).db
```

### Memory & CPU Monitoring

```bash
# Install monitoring tools
sudo apt install -y htop iotop

# Check running processes
htop
```

## Troubleshooting

### Port Already in Use

```bash
# Find process using port 5000
lsof -i :5000

# Kill process
kill -9 <PID>

# Or use different port
NODE_ENV=production PORT=5001 npm start
```

### Database Errors

```bash
# Reset database (WARNING: Deletes production data!)
rm /var/www/leave-management/database/leave_management.db
cd /var/www/leave-management/backend
npm run init-db
npm run seed-db
npm start
```

### Certificate Renewal Issues

```bash
# Manually renew certificate
sudo certbot renew

# Check renewal log
sudo  tail -f /var/log/letsencrypt/letsencrypt.log
```

### High Memory/CPU Usage

```bash
# Check what's consuming resources
ps aux --sort=-%cpu | head -10
ps aux --sort=-%mem | head -10

# Restart service if needed
sudo systemctl restart leave-backend
```

---

## Rollback Procedure

If deployment fails:

```bash
# Stop application
sudo systemctl stop leave-backend

# Restore from backup
cp /var/backups/leave_management_YYYYMMDD_HHMMSS.db \
   /var/www/leave-management/database/leave_management.db

# Restart
sudo systemctl start leave-backend

# Verify
curl https://yourdomain.com/api/health
```

## Performance Baseline

Target metrics for production:

| Metric | Target |
|--------|--------|
| API Response Time | < 200ms |
| Page Load Time | < 2s |
| Dashboard Load | < 3s |
| Report Generation | < 5s |
| Database Query | < 100ms |
| CPU Usage | < 60% |
| Memory Usage | < 500MB |
| Uptime | 99.9% |

---

For deployment support: devops@company.com
