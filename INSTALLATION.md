# Smart Campus IDS - Installation Guide

## Prerequisites

### System Requirements
- **Operating System**: Windows 10/11, Linux (Ubuntu 18.04+), or macOS 10.14+
- **Python**: 3.8 or higher
- **Node.js**: 14.0 or higher
- **RAM**: Minimum 4GB, Recommended 8GB+
- **Storage**: At least 2GB free space
- **Network**: Administrative access to network interface for packet capture

### Required Permissions
- **Windows**: Run as Administrator for packet capture
- **Linux/macOS**: Root privileges (`sudo`) for packet capture
- **Network**: Access to monitor network interfaces

## Installation Steps

### 1. Clone the Repository
```bash
git clone <repository-url>
cd smart-campus-ids
```

### 2. Python Environment Setup
```bash
# Create virtual environment (recommended)
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt
```

### 3. Frontend Setup
```bash
cd frontend
npm install
cd ..
```

### 4. Environment Configuration
```bash
# Copy environment template
cp .env.example .env

# Edit .env file with your configuration
# Windows:
notepad .env
# Linux/macOS:
nano .env
```

### 5. Database Initialization
```bash
python init_db.py
```

## Configuration

### Environment Variables (.env)
```env
# Database Configuration
DATABASE_URL=sqlite:///ids.db

# Security
SECRET_KEY=your-super-secret-key-change-this-in-production

# Email Configuration (for alerts)
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password

# SMS Configuration (Twilio - Optional)
TWILIO_ACCOUNT_SID=your-twilio-account-sid
TWILIO_AUTH_TOKEN=your-twilio-auth-token
TWILIO_PHONE_NUMBER=+1234567890

# Admin Contact Information
ADMIN_EMAIL=admin@campus.edu
ADMIN_PHONE=+1234567890

# Detection Thresholds
FAILED_LOGIN_THRESHOLD=5
DDOS_THRESHOLD=1000
PORT_SCAN_THRESHOLD=20

# Network Configuration
NETWORK_INTERFACE=eth0
```

### Network Interface Configuration

#### Windows
1. Open Command Prompt as Administrator
2. Run `ipconfig` to list network interfaces
3. Use the interface name in .env (e.g., "Ethernet", "Wi-Fi")

#### Linux
1. Run `ip link show` or `ifconfig` to list interfaces
2. Common interfaces: `eth0`, `wlan0`, `enp0s3`
3. Update NETWORK_INTERFACE in .env

#### macOS
1. Run `ifconfig` to list interfaces
2. Common interfaces: `en0`, `en1`
3. Update NETWORK_INTERFACE in .env

## Quick Start

### Option 1: Automated Startup (Recommended)
```bash
python start_system.py
```

### Option 2: Manual Startup
```bash
# Terminal 1 - Backend
python app.py

# Terminal 2 - Frontend
cd frontend
npm start
```

## Verification

### 1. Check Backend
- Open browser to `http://localhost:5000/api/status`
- Should return JSON with system status

### 2. Check Frontend
- Open browser to `http://localhost:3000`
- Should display the IDS dashboard

### 3. Test Packet Capture
1. Click "Start Capture" in the dashboard
2. Generate some network traffic
3. Verify packets appear in the dashboard

## Troubleshooting

### Common Issues

#### Permission Denied (Packet Capture)
**Windows:**
```bash
# Run as Administrator
Right-click Command Prompt → "Run as administrator"
python start_system.py
```

**Linux/macOS:**
```bash
sudo python start_system.py
```

#### Port Already in Use
```bash
# Check what's using port 5000
# Windows:
netstat -ano | findstr :5000
# Linux/macOS:
lsof -i :5000

# Kill the process or change port in app.py
```

#### Missing Dependencies
```bash
# Reinstall all dependencies
pip install --force-reinstall -r requirements.txt

# For frontend
cd frontend
rm -rf node_modules package-lock.json
npm install
```

#### Database Issues
```bash
# Reset database
rm ids.db
python init_db.py
```

#### Network Interface Not Found
1. List available interfaces:
   ```bash
   # Windows
   ipconfig
   
   # Linux/macOS
   ifconfig
   ```
2. Update NETWORK_INTERFACE in .env
3. Restart the system

### Performance Issues

#### High CPU Usage
- Reduce packet capture rate in settings
- Increase detection thresholds
- Use more specific network filters

#### Memory Issues
- Reduce packet buffer size
- Enable automatic log cleanup
- Monitor system resources

## Security Considerations

### Production Deployment
1. **Change default credentials**
2. **Use HTTPS** (configure reverse proxy)
3. **Firewall configuration** (restrict access)
4. **Regular updates** (keep dependencies updated)
5. **Log monitoring** (monitor system logs)

### Network Security
1. **Isolated network segment** for IDS
2. **Read-only network access** where possible
3. **Encrypted communications** for alerts
4. **Access control** for dashboard

## Advanced Configuration

### Custom ML Model
```python
# In anomaly_detector.py, modify model parameters
self.model = IsolationForest(
    contamination=0.1,  # Adjust based on your network
    n_estimators=200,   # More trees = better accuracy, slower training
    random_state=42
)
```

### Custom Alert Rules
```python
# In packet_capture.py, modify thresholds
DDOS_THRESHOLD = 2000  # packets per minute
PORT_SCAN_THRESHOLD = 50  # unique ports
BRUTE_FORCE_THRESHOLD = 20  # attempts per 5 minutes
```

### Database Migration (SQLite to PostgreSQL)
```bash
# Install PostgreSQL adapter
pip install psycopg2-binary

# Update DATABASE_URL in .env
DATABASE_URL=postgresql://user:password@localhost/ids_db

# Migrate data (custom script needed)
python migrate_database.py
```

## Support

### Getting Help
1. Check this documentation
2. Review log files in `logs/` directory
3. Check GitHub issues
4. Contact system administrator

### Log Files
- **Backend**: `logs/app.log`
- **Packet Capture**: `logs/capture.log`
- **Alerts**: `logs/alerts.log`

### Monitoring
- System metrics available at `/api/status`
- Real-time monitoring via WebSocket
- Dashboard provides live system health