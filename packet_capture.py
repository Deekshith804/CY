import threading
import time
import random
from datetime import datetime
from models import db, NetworkPacket
from anomaly_detector import AnomalyDetector
from alert_manager import AlertManager
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class PacketCapture:
    def __init__(self, interface='eth0', app=None):
        self.interface = interface
        self.app = app
        self.is_running = False
        self.packet_count = 0
        self.anomaly_detector = AnomalyDetector()
        self.alert_manager = AlertManager()
        self.capture_thread = None
        
    def start_capture(self):
        """Start packet capture in a separate thread"""
        if not self.is_running:
            self.is_running = True
            self.capture_thread = threading.Thread(target=self._simulate_packets)
            self.capture_thread.daemon = True
            self.capture_thread.start()
            logger.info(f"Started simulated packet capture on interface {self.interface}")
    
    def stop_capture(self):
        """Stop packet capture"""
        self.is_running = False
        if self.capture_thread:
            self.capture_thread.join()
        logger.info("Stopped packet capture")
    
    def _simulate_packets(self):
        """Simulate network packets for demo purposes"""
        sample_ips = [
            '192.168.1.100', '192.168.1.101', '192.168.1.102',
            '10.0.0.50', '10.0.0.51', '172.16.1.10',
            '203.0.113.1', '198.51.100.1', '192.0.2.1'
        ]
        
        protocols = ['TCP', 'UDP', 'ICMP']
        common_ports = [80, 443, 22, 23, 21, 25, 53, 110, 143, 993, 995, 3389]
        
        while self.is_running:
            try:
                # Generate random packet data
                packet_data = {
                    'timestamp': datetime.utcnow(),
                    'src_ip': random.choice(sample_ips),
                    'dst_ip': random.choice(sample_ips),
                    'protocol': random.choice(protocols),
                    'packet_size': random.randint(64, 1500),
                    'src_port': random.randint(1024, 65535),
                    'dst_port': random.choice(common_ports + [random.randint(1, 1023)]),
                    'flags': 'SYN' if random.random() > 0.7 else 'ACK'
                }
                
                # Occasionally generate suspicious patterns
                if random.random() < 0.1:  # 10% chance of suspicious activity
                    if random.random() < 0.3:  # DDoS simulation
                        packet_data['src_ip'] = '203.0.113.1'  # Attacker IP
                        packet_data['packet_size'] = random.randint(1400, 1500)
                    elif random.random() < 0.5:  # Port scan simulation
                        packet_data['src_ip'] = '198.51.100.1'  # Scanner IP
                        packet_data['dst_port'] = random.randint(1, 1024)
                    else:  # Brute force simulation
                        packet_data['src_ip'] = '192.0.2.1'  # Brute forcer IP
                        packet_data['dst_port'] = 22  # SSH
                
                with self.app.app_context():
                    self._store_and_analyze_packet(packet_data)
                
                # Sleep to control packet rate
                time.sleep(random.uniform(0.1, 2.0))
                
            except Exception as e:
                logger.error(f"Error in packet simulation: {e}")
                time.sleep(1)
    
    def _store_and_analyze_packet(self, packet_data):
        """Store packet in database and perform analysis"""
        try:
            # Create packet record
            packet_record = NetworkPacket(**packet_data)
            
            # Perform anomaly detection
            is_anomaly, anomaly_score = self.anomaly_detector.detect_anomaly(packet_data)
            packet_record.is_anomaly = is_anomaly
            packet_record.anomaly_score = anomaly_score
            
            # Store in database
            db.session.add(packet_record)
            db.session.commit()
            
            self.packet_count += 1
            
            # Check for attack patterns
            self._check_attack_patterns(packet_data)
            
            # Trigger alerts if anomaly detected
            if is_anomaly:
                self.alert_manager.create_alert(
                    alert_type='ANOMALY_DETECTED',
                    severity='MEDIUM',
                    source_ip=packet_data['src_ip'],
                    target_ip=packet_data['dst_ip'],
                    description=f"Anomalous network activity detected from {packet_data['src_ip']} (Score: {anomaly_score:.2f})"
                )
            
        except Exception as e:
            logger.error(f"Error storing packet: {e}")
            db.session.rollback()
    
    def _check_attack_patterns(self, packet_data):
        """Check for known attack patterns"""
        # Check for potential DDoS
        self._check_ddos_pattern(packet_data)
        
        # Check for port scanning
        self._check_port_scan_pattern(packet_data)
        
        # Check for brute force attempts (SSH, HTTP, etc.)
        self._check_brute_force_pattern(packet_data)
    
    def _check_ddos_pattern(self, packet_data):
        """Check for DDoS attack patterns"""
        # Count packets from same source in last minute
        one_minute_ago = datetime.utcnow().timestamp() - 60
        
        recent_packets = NetworkPacket.query.filter(
            NetworkPacket.src_ip == packet_data['src_ip'],
            NetworkPacket.timestamp >= datetime.fromtimestamp(one_minute_ago)
        ).count()
        
        if recent_packets > 50:  # Lower threshold for demo
            self.alert_manager.create_alert(
                alert_type='DDOS_ATTACK',
                severity='CRITICAL',
                source_ip=packet_data['src_ip'],
                description=f"Potential DDoS attack detected from {packet_data['src_ip']} ({recent_packets} packets/minute)"
            )
    
    def _check_port_scan_pattern(self, packet_data):
        """Check for port scanning patterns"""
        if packet_data['dst_port']:
            # Count unique destination ports from same source in last minute
            one_minute_ago = datetime.utcnow().timestamp() - 60
            
            unique_ports = db.session.query(NetworkPacket.dst_port).filter(
                NetworkPacket.src_ip == packet_data['src_ip'],
                NetworkPacket.dst_ip == packet_data['dst_ip'],
                NetworkPacket.timestamp >= datetime.fromtimestamp(one_minute_ago),
                NetworkPacket.dst_port.isnot(None)
            ).distinct().count()
            
            if unique_ports > 10:  # Lower threshold for demo
                self.alert_manager.create_alert(
                    alert_type='PORT_SCAN',
                    severity='HIGH',
                    source_ip=packet_data['src_ip'],
                    target_ip=packet_data['dst_ip'],
                    description=f"Port scan detected from {packet_data['src_ip']} to {packet_data['dst_ip']} ({unique_ports} ports scanned)"
                )
    
    def _check_brute_force_pattern(self, packet_data):
        """Check for brute force attack patterns"""
        # Focus on common service ports (SSH: 22, HTTP: 80, HTTPS: 443, etc.)
        sensitive_ports = [22, 23, 80, 443, 3389, 21, 25, 110, 143, 993, 995]
        
        if packet_data['dst_port'] in sensitive_ports:
            # Count connection attempts to same port from same source
            five_minutes_ago = datetime.utcnow().timestamp() - 300
            
            attempts = NetworkPacket.query.filter(
                NetworkPacket.src_ip == packet_data['src_ip'],
                NetworkPacket.dst_port == packet_data['dst_port'],
                NetworkPacket.timestamp >= datetime.fromtimestamp(five_minutes_ago)
            ).count()
            
            if attempts > 5:  # Lower threshold for demo
                self.alert_manager.create_alert(
                    alert_type='BRUTE_FORCE',
                    severity='HIGH',
                    source_ip=packet_data['src_ip'],
                    target_ip=packet_data['dst_ip'],
                    description=f"Brute force attack detected from {packet_data['src_ip']} on port {packet_data['dst_port']} ({attempts} attempts)"
                )
    
    def get_stats(self):
        """Get capture statistics"""
        return {
            'is_running': self.is_running,
            'packet_count': self.packet_count,
            'interface': self.interface
        }