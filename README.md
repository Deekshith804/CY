# 🛡️ Smart Campus Network Intrusion Detection System (IDS)

[![Python](https://img.shields.io/badge/Python-3.8+-blue.svg)](https://python.org)
[![React](https://img.shields.io/badge/React-18.0+-61DAFB.svg)](https://reactjs.org)
[![Flask](https://img.shields.io/badge/Flask-2.3+-000000.svg)](https://flask.palletsprojects.com)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

A comprehensive full-stack real-time network intrusion detection system designed for campus environments. This system monitors network traffic, detects suspicious activities using machine learning, and provides instant alerts to administrators through an intuitive dashboard.

## 🚀 Features

### 🔍 Detection Capabilities
- **Real-time Packet Analysis**: Live network traffic monitoring and analysis
- **Machine Learning Detection**: Isolation Forest algorithm for anomaly detection
- **Attack Pattern Recognition**: 
  - DDoS attacks (traffic spike detection)
  - Port scanning patterns
  - Brute-force login attempts
  - Unauthorized access attempts
- **Threshold-based Rules**: Configurable detection thresholds for known attack patterns

### 📊 Dashboard & Analytics
- **Real-time Monitoring**: Live system metrics and network statistics
- **Interactive Visualizations**: Charts and graphs for traffic analysis
- **Alert Management**: Comprehensive alert viewing, filtering, and resolution
- **Historical Analytics**: Trend analysis and reporting capabilities

### 🔔 Alert System
- **Multi-channel Notifications**: Email and SMS alert integration
- **Severity Classification**: LOW, MEDIUM, HIGH, CRITICAL alert levels
- **Real-time Updates**: WebSocket-based live notifications
- **Alert Resolution Tracking**: Complete alert lifecycle management

## 🏗️ Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Network       │    │   IDS Engine     │    │   Dashboard     │
│   Traffic       │───▶│                  │───▶│                 │
│                 │    │  • Packet Capture│    │  • React.js     │
│  • Live Packets │    │  • ML Analysis   │    │  • Real-time UI │
│  • Protocols    │    │  • Alert Engine  │    │  • Analytics    │
│  • Metadata     │    │  • Database      │    │  • Management   │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

### Technology Stack
- **Backend**: Python Flask with SQLAlchemy ORM
- **Frontend**: React.js with Ant Design components
- **Database**: SQLite (production-ready for PostgreSQL)
- **ML Engine**: Scikit-learn Isolation Forest
- **Real-time**: WebSocket connections via Flask-SocketIO
- **Packet Capture**: Scapy library (with Windows simulation mode)

## 🚀 Quick Start

### Prerequisites
- Python 3.8 or higher
- Node.js 14.0 or higher
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Deekshith804/CY.git
   cd CY
   ```

2. **Set up Python environment**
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

3. **Set up Frontend**
   ```bash
   cd frontend
   npm install
   cd ..
   ```

4. **Configure Environment**
   ```bash
   # Copy environment template
   cp .env.example .env
   # Edit .env with your configuration
   ```

5. **Initialize Database**
   ```bash
   python init_db.py
   ```

6. **Start the System**
   ```bash
   # Option 1: Automated startup (recommended)
   python start_system.py
   
   # Option 2: Manual startup
   # Terminal 1 - Backend
   python app.py
   # Terminal 2 - Frontend
   cd frontend && npm start
   ```

7. **Access the Dashboard**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

## 📖 Documentation

- [Installation Guide](INSTALLATION.md) - Detailed setup instructions
- [Architecture Overview](ARCHITECTURE.md) - System design and components
- [API Documentation](docs/API.md) - REST API endpoints
- [Configuration Guide](docs/CONFIGURATION.md) - System configuration options

## 🔧 Configuration

### Environment Variables (.env)
```env
# Database
DATABASE_URL=sqlite:///ids.db

# Security
SECRET_KEY=your-secret-key

# Email Alerts
EMAIL_USER=your-email@domain.com
EMAIL_PASSWORD=your-app-password

# Detection Thresholds
DDOS_THRESHOLD=100
PORT_SCAN_THRESHOLD=10
FAILED_LOGIN_THRESHOLD=5

# Network Interface
NETWORK_INTERFACE=eth0
```

## 🎯 Usage Examples

### Starting Packet Capture
```python
# Via API
POST /api/capture/start

# Via Dashboard
Click "Start Capture" button in the dashboard
```

### Viewing Alerts
```python
# Get active alerts
GET /api/alerts?active_only=true

# Resolve an alert
POST /api/alerts/123/resolve
```

### Training ML Model
```python
# Train with recent data
POST /api/model/train
```

## 🔒 Security Features

- **Passive Monitoring**: Read-only network access
- **Encrypted Storage**: Secure database storage
- **Access Control**: Dashboard authentication
- **Audit Logging**: Complete activity tracking
- **Data Privacy**: Configurable data retention

## 📊 Performance

- **Real-time Processing**: Sub-second packet analysis
- **Scalable Architecture**: Horizontal scaling support
- **Low Resource Usage**: Optimized for campus environments
- **High Availability**: Fault-tolerant design

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built for campus network security
- Inspired by modern IDS/IPS systems
- Uses open-source machine learning libraries
- Designed for educational and research purposes

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/Deekshith804/CY/issues)
- **Documentation**: [Wiki](https://github.com/Deekshith804/CY/wiki)
- **Email**: support@campus-ids.edu

---

**⚠️ Disclaimer**: This system is designed for educational and authorized network monitoring purposes only. Ensure compliance with local laws and regulations before deployment.