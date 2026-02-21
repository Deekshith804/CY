from flask import Flask, request, jsonify
from flask_socketio import SocketIO, emit
from flask_cors import CORS
from datetime import datetime, timedelta
import threading
import time
import psutil
import logging

from config import Config
from models import db, NetworkPacket, Alert, AttackPattern, SystemMetrics
from packet_capture import PacketCapture
from alert_manager import AlertManager
from anomaly_detector import AnomalyDetector

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize Flask app
app = Flask(__name__)
app.config.from_object(Config)

# Initialize extensions
db.init_app(app)
socketio = SocketIO(app, cors_allowed_origins="*")
CORS(app)

# Initialize components
packet_capture = None
alert_manager = AlertManager()
anomaly_detector = AnomalyDetector()

def initialize_system():
    """Initialize the IDS system"""
    global packet_capture
    
    # Create database tables
    with app.app_context():
        db.create_all()
    
    # Initialize packet capture
    packet_capture = PacketCapture(
        interface=Config.NETWORK_INTERFACE,
        app=app
    )
    
    # Start system monitoring
    start_system_monitoring()
    
    logger.info("IDS System initialized successfully")

def start_system_monitoring():
    """Start system monitoring thread"""
    def monitor_system():
        while True:
            try:
                # Collect system metrics
                cpu_usage = psutil.cpu_percent()
                memory_usage = psutil.virtual_memory().percent
                network_stats = psutil.net_io_counters()
                
                # Count recent packets and alerts
                one_hour_ago = datetime.utcnow() - timedelta(hours=1)
                total_packets = NetworkPacket.query.filter(
                    NetworkPacket.timestamp >= one_hour_ago
                ).count()
                
                anomalous_packets = NetworkPacket.query.filter(
                    NetworkPacket.timestamp >= one_hour_ago,
                    NetworkPacket.is_anomaly == True
                ).count()
                
                active_alerts = Alert.query.filter_by(is_resolved=False).count()
                
                # Store metrics
                metrics = SystemMetrics(
                    total_packets=total_packets,
                    anomalous_packets=anomalous_packets,
                    active_alerts=active_alerts,
                    cpu_usage=cpu_usage,
                    memory_usage=memory_usage,
                    network_utilization=min(100, (network_stats.bytes_sent + network_stats.bytes_recv) / 1024 / 1024)  # MB
                )
                
                db.session.add(metrics)
                db.session.commit()
                
                # Emit real-time updates
                socketio.emit('system_metrics', {
                    'cpu_usage': cpu_usage,
                    'memory_usage': memory_usage,
                    'total_packets': total_packets,
                    'anomalous_packets': anomalous_packets,
                    'active_alerts': active_alerts,
                    'timestamp': datetime.utcnow().isoformat()
                })
                
            except Exception as e:
                logger.error(f"Error in system monitoring: {e}")
            
            time.sleep(30)  # Update every 30 seconds
    
    monitoring_thread = threading.Thread(target=monitor_system, daemon=True)
    monitoring_thread.start()

# API Routes

@app.route('/api/status', methods=['GET'])
def get_system_status():
    """Get system status"""
    capture_stats = packet_capture.get_stats() if packet_capture else {}
    alert_stats = alert_manager.get_alert_statistics()
    model_info = anomaly_detector.get_model_info()
    
    return jsonify({
        'status': 'running',
        'timestamp': datetime.utcnow().isoformat(),
        'packet_capture': capture_stats,
        'alerts': alert_stats,
        'ml_model': model_info
    })

@app.route('/api/capture/start', methods=['POST'])
def start_capture():
    """Start packet capture"""
    if packet_capture:
        packet_capture.start_capture()
        return jsonify({'message': 'Packet capture started', 'status': 'success'})
    return jsonify({'message': 'Packet capture not initialized', 'status': 'error'}), 500

@app.route('/api/capture/stop', methods=['POST'])
def stop_capture():
    """Stop packet capture"""
    if packet_capture:
        packet_capture.stop_capture()
        return jsonify({'message': 'Packet capture stopped', 'status': 'success'})
    return jsonify({'message': 'Packet capture not initialized', 'status': 'error'}), 500

@app.route('/api/packets', methods=['GET'])
def get_packets():
    """Get recent network packets"""
    limit = request.args.get('limit', 100, type=int)
    offset = request.args.get('offset', 0, type=int)
    
    packets = NetworkPacket.query.order_by(
        NetworkPacket.timestamp.desc()
    ).offset(offset).limit(limit).all()
    
    return jsonify([{
        'id': p.id,
        'timestamp': p.timestamp.isoformat(),
        'src_ip': p.src_ip,
        'dst_ip': p.dst_ip,
        'src_port': p.src_port,
        'dst_port': p.dst_port,
        'protocol': p.protocol,
        'packet_size': p.packet_size,
        'is_anomaly': p.is_anomaly,
        'anomaly_score': p.anomaly_score
    } for p in packets])

@app.route('/api/alerts', methods=['GET'])
def get_alerts():
    """Get alerts"""
    active_only = request.args.get('active_only', 'false').lower() == 'true'
    limit = request.args.get('limit', 50, type=int)
    
    query = Alert.query
    if active_only:
        query = query.filter_by(is_resolved=False)
    
    alerts = query.order_by(Alert.timestamp.desc()).limit(limit).all()
    
    return jsonify([{
        'id': a.id,
        'timestamp': a.timestamp.isoformat(),
        'alert_type': a.alert_type,
        'severity': a.severity,
        'source_ip': a.source_ip,
        'target_ip': a.target_ip,
        'description': a.description,
        'is_resolved': a.is_resolved,
        'resolved_at': a.resolved_at.isoformat() if a.resolved_at else None,
        'resolved_by': a.resolved_by
    } for a in alerts])

@app.route('/api/alerts/<int:alert_id>/resolve', methods=['POST'])
def resolve_alert(alert_id):
    """Resolve an alert"""
    data = request.get_json()
    resolved_by = data.get('resolved_by', 'admin')
    
    success = alert_manager.resolve_alert(alert_id, resolved_by)
    
    if success:
        return jsonify({'message': 'Alert resolved successfully', 'status': 'success'})
    return jsonify({'message': 'Failed to resolve alert', 'status': 'error'}), 400

@app.route('/api/analytics/traffic', methods=['GET'])
def get_traffic_analytics():
    """Get traffic analytics data"""
    hours = request.args.get('hours', 24, type=int)
    start_time = datetime.utcnow() - timedelta(hours=hours)
    
    # Traffic over time
    traffic_data = db.session.query(
        db.func.strftime('%Y-%m-%d %H:00:00', NetworkPacket.timestamp).label('hour'),
        db.func.count(NetworkPacket.id).label('packet_count'),
        db.func.sum(NetworkPacket.packet_size).label('total_bytes')
    ).filter(
        NetworkPacket.timestamp >= start_time
    ).group_by('hour').all()
    
    # Top source IPs
    top_sources = db.session.query(
        NetworkPacket.src_ip,
        db.func.count(NetworkPacket.id).label('packet_count')
    ).filter(
        NetworkPacket.timestamp >= start_time
    ).group_by(NetworkPacket.src_ip).order_by(
        db.func.count(NetworkPacket.id).desc()
    ).limit(10).all()
    
    # Protocol distribution
    protocol_dist = db.session.query(
        NetworkPacket.protocol,
        db.func.count(NetworkPacket.id).label('count')
    ).filter(
        NetworkPacket.timestamp >= start_time
    ).group_by(NetworkPacket.protocol).all()
    
    return jsonify({
        'traffic_over_time': [
            {
                'hour': row.hour,
                'packet_count': row.packet_count,
                'total_bytes': row.total_bytes or 0
            } for row in traffic_data
        ],
        'top_source_ips': [
            {
                'ip': row.src_ip,
                'packet_count': row.packet_count
            } for row in top_sources
        ],
        'protocol_distribution': [
            {
                'protocol': row.protocol,
                'count': row.count
            } for row in protocol_dist
        ]
    })

@app.route('/api/analytics/attacks', methods=['GET'])
def get_attack_analytics():
    """Get attack analytics data"""
    hours = request.args.get('hours', 24, type=int)
    start_time = datetime.utcnow() - timedelta(hours=hours)
    
    # Attack types over time
    attack_data = db.session.query(
        db.func.strftime('%Y-%m-%d %H:00:00', Alert.timestamp).label('hour'),
        Alert.alert_type,
        db.func.count(Alert.id).label('count')
    ).filter(
        Alert.timestamp >= start_time
    ).group_by('hour', Alert.alert_type).all()
    
    # Severity distribution
    severity_dist = db.session.query(
        Alert.severity,
        db.func.count(Alert.id).label('count')
    ).filter(
        Alert.timestamp >= start_time
    ).group_by(Alert.severity).all()
    
    return jsonify({
        'attacks_over_time': [
            {
                'hour': row.hour,
                'attack_type': row.alert_type,
                'count': row.count
            } for row in attack_data
        ],
        'severity_distribution': [
            {
                'severity': row.severity,
                'count': row.count
            } for row in severity_dist
        ]
    })

@app.route('/api/model/train', methods=['POST'])
def train_model():
    """Train the anomaly detection model"""
    try:
        # Get training data from recent packets
        training_packets = NetworkPacket.query.filter(
            NetworkPacket.timestamp >= datetime.utcnow() - timedelta(days=7)
        ).all()
        
        if len(training_packets) < 100:
            return jsonify({
                'message': 'Insufficient training data. Need at least 100 packets.',
                'status': 'error'
            }), 400
        
        # Convert to training format
        training_data = []
        for packet in training_packets:
            training_data.append({
                'timestamp': packet.timestamp,
                'src_ip': packet.src_ip,
                'dst_ip': packet.dst_ip,
                'src_port': packet.src_port,
                'dst_port': packet.dst_port,
                'protocol': packet.protocol,
                'packet_size': packet.packet_size
            })
        
        # Train model
        success = anomaly_detector.train_model(training_data)
        
        if success:
            return jsonify({
                'message': f'Model trained successfully with {len(training_data)} samples',
                'status': 'success'
            })
        else:
            return jsonify({
                'message': 'Failed to train model',
                'status': 'error'
            }), 500
            
    except Exception as e:
        logger.error(f"Error training model: {e}")
        return jsonify({
            'message': f'Error training model: {str(e)}',
            'status': 'error'
        }), 500

# WebSocket events
@socketio.on('connect')
def handle_connect():
    """Handle client connection"""
    emit('connected', {'message': 'Connected to IDS system'})
    logger.info('Client connected to WebSocket')

@socketio.on('disconnect')
def handle_disconnect():
    """Handle client disconnection"""
    logger.info('Client disconnected from WebSocket')

if __name__ == '__main__':
    with app.app_context():
        initialize_system()
    
    # Start the application
    socketio.run(app, host='0.0.0.0', port=5000, debug=True)