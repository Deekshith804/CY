#!/usr/bin/env python3
"""
Database initialization script for Smart Campus IDS
"""

from app import app
from models import db, NetworkPacket, Alert, AttackPattern, SystemMetrics
from datetime import datetime, timedelta
import random
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def create_sample_data():
    """Create sample data for testing and demonstration"""
    logger.info("Creating sample data...")
    
    # Sample IP addresses
    sample_ips = [
        '192.168.1.100', '192.168.1.101', '192.168.1.102',
        '10.0.0.50', '10.0.0.51', '172.16.1.10',
        '203.0.113.1', '198.51.100.1', '192.0.2.1'  # External IPs
    ]
    
    # Sample protocols and ports
    protocols = ['TCP', 'UDP', 'ICMP']
    common_ports = [80, 443, 22, 23, 21, 25, 53, 110, 143, 993, 995, 3389]
    
    # Create sample network packets
    base_time = datetime.utcnow() - timedelta(hours=24)
    
    for i in range(1000):
        timestamp = base_time + timedelta(minutes=random.randint(0, 1440))
        
        packet = NetworkPacket(
            timestamp=timestamp,
            src_ip=random.choice(sample_ips),
            dst_ip=random.choice(sample_ips),
            src_port=random.randint(1024, 65535),
            dst_port=random.choice(common_ports + [random.randint(1, 1023)]),
            protocol=random.choice(protocols),
            packet_size=random.randint(64, 1500),
            is_anomaly=random.random() < 0.05,  # 5% anomalies
            anomaly_score=random.random()
        )
        
        db.session.add(packet)
    
    # Create sample alerts
    alert_types = ['DDOS_ATTACK', 'PORT_SCAN', 'BRUTE_FORCE', 'ANOMALY_DETECTED']
    severities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
    
    for i in range(50):
        timestamp = base_time + timedelta(minutes=random.randint(0, 1440))
        
        alert = Alert(
            timestamp=timestamp,
            alert_type=random.choice(alert_types),
            severity=random.choice(severities),
            source_ip=random.choice(sample_ips),
            target_ip=random.choice(sample_ips) if random.random() > 0.3 else None,
            description=f"Sample alert {i+1} - {random.choice(alert_types)} detected",
            is_resolved=random.random() > 0.3,  # 70% resolved
            resolved_at=timestamp + timedelta(minutes=random.randint(5, 120)) if random.random() > 0.3 else None,
            resolved_by='admin' if random.random() > 0.3 else None
        )
        
        db.session.add(alert)
    
    # Create sample attack patterns
    for i in range(20):
        timestamp = base_time + timedelta(minutes=random.randint(0, 1440))
        
        pattern = AttackPattern(
            timestamp=timestamp,
            attack_type=random.choice(['PORT_SCAN', 'BRUTE_FORCE', 'DDOS_ATTACK']),
            source_ip=random.choice(sample_ips),
            target_ip=random.choice(sample_ips),
            port_range=f"{random.randint(1, 1000)}-{random.randint(1001, 65535)}",
            packet_count=random.randint(10, 1000),
            duration=random.randint(30, 3600),
            is_blocked=random.random() > 0.5
        )
        
        db.session.add(pattern)
    
    # Create sample system metrics
    for i in range(48):  # 48 hours of hourly data
        timestamp = base_time + timedelta(hours=i)
        
        metrics = SystemMetrics(
            timestamp=timestamp,
            total_packets=random.randint(500, 2000),
            anomalous_packets=random.randint(0, 100),
            active_alerts=random.randint(0, 10),
            cpu_usage=random.uniform(10, 80),
            memory_usage=random.uniform(30, 90),
            network_utilization=random.uniform(5, 95)
        )
        
        db.session.add(metrics)
    
    try:
        db.session.commit()
        logger.info("Sample data created successfully!")
    except Exception as e:
        logger.error(f"Error creating sample data: {e}")
        db.session.rollback()

def main():
    """Main initialization function"""
    with app.app_context():
        logger.info("Initializing Smart Campus IDS database...")
        
        # Drop all tables and recreate (for clean start)
        db.drop_all()
        db.create_all()
        
        logger.info("Database tables created successfully!")
        
        # Create sample data for demonstration
        create_sample_data()
        
        logger.info("Database initialization completed!")
        logger.info("You can now start the IDS system with: python app.py")

if __name__ == '__main__':
    main()