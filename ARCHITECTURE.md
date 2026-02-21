# Smart Campus IDS - System Architecture

## Overview

The Smart Campus Network Intrusion Detection System is a full-stack application designed to monitor network traffic in real-time, detect suspicious activities using machine learning, and provide instant alerts to administrators.

## System Components

### 1. Backend (Python Flask)
- **API Server**: RESTful API for data access and system control
- **WebSocket Server**: Real-time communication with frontend
- **Packet Capture Engine**: Network traffic monitoring using Scapy
- **ML Anomaly Detection**: Isolation Forest model for anomaly detection
- **Alert Management**: Email/SMS notification system
- **Database Layer**: SQLAlchemy ORM with SQLite/PostgreSQL

### 2. Frontend (React.js)
- **Dashboard**: Real-time system monitoring and metrics
- **Alert Management**: View, filter, and resolve security alerts
- **Network Traffic**: Live packet analysis and filtering
- **Analytics**: Historical data visualization and reporting
- **Settings**: System configuration and model training

### 3. Database Schema
- **NetworkPacket**: Individual packet records with features
- **Alert**: Security alerts and their resolution status
- **AttackPattern**: Detected attack patterns and signatures
- **SystemMetrics**: System performance and health metrics

## Data Flow Architecture

```
Network Traffic → Packet Capture → Feature Extraction → ML Analysis → Alert Generation
                                                    ↓
Database Storage ← API Layer ← WebSocket ← Frontend Dashboard
```

### Detailed Data Flow

1. **Packet Capture**
   - Scapy captures raw network packets
   - Extracts features: IP addresses, ports, protocols, packet size, timestamps
   - Stores packet metadata in database

2. **Anomaly Detection**
   - Feature engineering: time-based features, protocol encoding
   - Isolation Forest model predicts anomaly probability
   - Threshold-based rules for known attack patterns

3. **Alert Generation**
   - Anomalies trigger alert creation
   - Pattern matching for specific attack types
   - Alert severity classification (LOW, MEDIUM, HIGH, CRITICAL)

4. **Real-time Updates**
   - WebSocket connections push live data to frontend
   - Dashboard updates metrics and visualizations
   - Instant alert notifications

## Machine Learning Pipeline

### Feature Engineering
```python
features = {
    'packet_size': packet.size,
    'src_port': packet.src_port,
    'dst_port': packet.dst_port,
    'hour': timestamp.hour,
    'day_of_week': timestamp.weekday(),
    'protocol_tcp': 1 if protocol == 'TCP' else 0,
    'protocol_udp': 1 if protocol == 'UDP' else 0,
    'protocol_icmp': 1 if protocol == 'ICMP' else 0
}
```

### Model Architecture
- **Algorithm**: Isolation Forest (unsupervised anomaly detection)
- **Features**: 8 engineered features from packet data
- **Training**: Periodic retraining with historical data
- **Prediction**: Real-time anomaly scoring for each packet

### Detection Rules
1. **DDoS Detection**: Packet count threshold per source IP
2. **Port Scanning**: Unique destination ports per source IP
3. **Brute Force**: Connection attempts to sensitive ports
4. **Anomaly Detection**: ML model predictions above threshold

## Security Architecture

### Network Security
- **Passive Monitoring**: Read-only network access
- **Encrypted Communications**: HTTPS for web interface
- **Access Control**: Authentication for dashboard access
- **Network Segmentation**: Isolated monitoring network

### Data Security
- **Database Encryption**: Encrypted sensitive data storage
- **Secure Communications**: TLS for API communications
- **Audit Logging**: Complete activity audit trail
- **Data Retention**: Configurable data retention policies

## Scalability Design

### Horizontal Scaling
- **Multiple Sensors**: Deploy multiple packet capture nodes
- **Load Balancing**: Distribute processing across nodes
- **Database Clustering**: Scale database with read replicas
- **Microservices**: Split components into separate services

### Performance Optimization
- **Packet Filtering**: BPF filters to reduce processing load
- **Batch Processing**: Process packets in batches
- **Caching**: Redis for frequently accessed data
- **Asynchronous Processing**: Non-blocking I/O operations

## Deployment Architecture

### Development Environment
```
Developer Machine
├── Python Backend (Flask)
├── React Frontend (Development Server)
├── SQLite Database
└── Local Network Interface
```

### Production Environment
```
Production Server
├── Nginx (Reverse Proxy)
├── Gunicorn (WSGI Server)
├── React Build (Static Files)
├── PostgreSQL Database
├── Redis Cache
└── Network TAP/Mirror Port
```

### High Availability Setup
```
Load Balancer
├── IDS Node 1 (Active)
├── IDS Node 2 (Standby)
├── Database Cluster (Primary/Replica)
└── Shared Storage (Logs/Models)
```

## API Architecture

### RESTful Endpoints
```
GET  /api/status           - System status
POST /api/capture/start    - Start packet capture
POST /api/capture/stop     - Stop packet capture
GET  /api/packets          - Retrieve packets
GET  /api/alerts           - Retrieve alerts
POST /api/alerts/:id/resolve - Resolve alert
GET  /api/analytics/traffic - Traffic analytics
GET  /api/analytics/attacks - Attack analytics
POST /api/model/train      - Train ML model
```

### WebSocket Events
```
connect                    - Client connection
disconnect                 - Client disconnection
system_metrics            - Real-time system metrics
new_alert                 - New security alert
new_packet                - New network packet
```

## Configuration Management

### Environment Variables
- Database connection strings
- SMTP/SMS credentials
- Detection thresholds
- Network interface settings
- Security keys and tokens

### Runtime Configuration
- ML model parameters
- Alert notification settings
- Dashboard refresh rates
- Data retention policies

## Monitoring and Logging

### System Metrics
- CPU and memory usage
- Network utilization
- Packet processing rate
- Alert generation rate
- Database performance

### Application Logs
- Packet capture events
- Alert generation
- API access logs
- Error and exception logs
- Security audit logs

### Health Checks
- Service availability
- Database connectivity
- Network interface status
- ML model performance
- Alert delivery status

## Integration Points

### External Systems
- **SIEM Integration**: Forward alerts to security platforms
- **Network Management**: Integration with network monitoring tools
- **Ticketing Systems**: Automatic ticket creation for alerts
- **Threat Intelligence**: External threat feed integration

### APIs and Protocols
- **SNMP**: Network device monitoring
- **Syslog**: Log aggregation
- **REST APIs**: Third-party integrations
- **Webhooks**: Real-time notifications

## Future Enhancements

### Planned Features
1. **Deep Packet Inspection**: Application layer analysis
2. **Behavioral Analytics**: User and entity behavior analysis
3. **Threat Hunting**: Interactive investigation tools
4. **Automated Response**: Automatic threat mitigation
5. **Cloud Integration**: AWS/Azure deployment options

### Scalability Improvements
1. **Stream Processing**: Apache Kafka for high-throughput
2. **Distributed ML**: Spark MLlib for large-scale training
3. **Container Orchestration**: Kubernetes deployment
4. **Edge Computing**: Distributed sensor network
5. **AI/ML Enhancements**: Deep learning models

This architecture provides a solid foundation for network security monitoring while maintaining flexibility for future enhancements and scaling requirements.