import smtplib
import threading
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime
from models import db, Alert
from config import Config
import logging

try:
    from twilio.rest import Client as TwilioClient
    TWILIO_AVAILABLE = True
except ImportError:
    TWILIO_AVAILABLE = False

logger = logging.getLogger(__name__)

class AlertManager:
    def __init__(self):
        self.email_enabled = bool(Config.EMAIL_USER and Config.EMAIL_PASSWORD)
        self.sms_enabled = TWILIO_AVAILABLE and bool(Config.TWILIO_ACCOUNT_SID and Config.TWILIO_AUTH_TOKEN)
        
        if self.sms_enabled:
            self.twilio_client = TwilioClient(Config.TWILIO_ACCOUNT_SID, Config.TWILIO_AUTH_TOKEN)
        
        logger.info(f"Alert Manager initialized - Email: {self.email_enabled}, SMS: {self.sms_enabled}")
    
    def create_alert(self, alert_type, severity, source_ip, description, target_ip=None):
        """Create and process a new alert"""
        try:
            # Create alert record
            alert = Alert(
                alert_type=alert_type,
                severity=severity,
                source_ip=source_ip,
                target_ip=target_ip,
                description=description
            )
            
            db.session.add(alert)
            db.session.commit()
            
            logger.info(f"Alert created: {alert_type} from {source_ip} - {severity}")
            
            # Send notifications asynchronously
            if severity in ['HIGH', 'CRITICAL']:
                threading.Thread(
                    target=self._send_notifications,
                    args=(alert,),
                    daemon=True
                ).start()
            
            return alert
            
        except Exception as e:
            logger.error(f"Error creating alert: {e}")
            db.session.rollback()
            return None
    
    def _send_notifications(self, alert):
        """Send email and SMS notifications"""
        try:
            # Send email notification
            if self.email_enabled:
                self._send_email_alert(alert)
            
            # Send SMS notification for critical alerts
            if self.sms_enabled and alert.severity == 'CRITICAL':
                self._send_sms_alert(alert)
                
        except Exception as e:
            logger.error(f"Error sending notifications: {e}")
    
    def _send_email_alert(self, alert):
        """Send email alert to administrators"""
        try:
            msg = MIMEMultipart()
            msg['From'] = Config.EMAIL_USER
            msg['To'] = Config.ADMIN_EMAIL
            msg['Subject'] = f"[IDS Alert - {alert.severity}] {alert.alert_type}"
            
            # Create email body
            body = self._create_email_body(alert)
            msg.attach(MIMEText(body, 'html'))
            
            # Send email
            with smtplib.SMTP(Config.SMTP_SERVER, Config.SMTP_PORT) as server:
                server.starttls()
                server.login(Config.EMAIL_USER, Config.EMAIL_PASSWORD)
                server.send_message(msg)
            
            logger.info(f"Email alert sent for {alert.alert_type}")
            
        except Exception as e:
            logger.error(f"Error sending email alert: {e}")
    
    def _send_sms_alert(self, alert):
        """Send SMS alert for critical incidents"""
        try:
            message_body = f"CRITICAL IDS Alert: {alert.alert_type}\nSource: {alert.source_ip}\nTime: {alert.timestamp.strftime('%Y-%m-%d %H:%M:%S')}\n{alert.description[:100]}..."
            
            self.twilio_client.messages.create(
                body=message_body,
                from_=Config.TWILIO_PHONE_NUMBER,
                to=Config.ADMIN_PHONE
            )
            
            logger.info(f"SMS alert sent for {alert.alert_type}")
            
        except Exception as e:
            logger.error(f"Error sending SMS alert: {e}")
    
    def _create_email_body(self, alert):
        """Create HTML email body for alert"""
        severity_colors = {
            'LOW': '#28a745',
            'MEDIUM': '#ffc107',
            'HIGH': '#fd7e14',
            'CRITICAL': '#dc3545'
        }
        
        color = severity_colors.get(alert.severity, '#6c757d')
        
        html_body = f"""
        <html>
        <body style="font-family: Arial, sans-serif; margin: 20px;">
            <div style="border-left: 4px solid {color}; padding-left: 20px;">
                <h2 style="color: {color}; margin-top: 0;">
                    🚨 Network Intrusion Alert - {alert.severity}
                </h2>
                
                <table style="border-collapse: collapse; width: 100%; margin: 20px 0;">
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd; background-color: #f8f9fa; font-weight: bold;">Alert Type:</td>
                        <td style="padding: 8px; border: 1px solid #ddd;">{alert.alert_type}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd; background-color: #f8f9fa; font-weight: bold;">Timestamp:</td>
                        <td style="padding: 8px; border: 1px solid #ddd;">{alert.timestamp.strftime('%Y-%m-%d %H:%M:%S UTC')}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd; background-color: #f8f9fa; font-weight: bold;">Source IP:</td>
                        <td style="padding: 8px; border: 1px solid #ddd;">{alert.source_ip}</td>
                    </tr>
                    {f'<tr><td style="padding: 8px; border: 1px solid #ddd; background-color: #f8f9fa; font-weight: bold;">Target IP:</td><td style="padding: 8px; border: 1px solid #ddd;">{alert.target_ip}</td></tr>' if alert.target_ip else ''}
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd; background-color: #f8f9fa; font-weight: bold;">Description:</td>
                        <td style="padding: 8px; border: 1px solid #ddd;">{alert.description}</td>
                    </tr>
                </table>
                
                <div style="margin-top: 20px; padding: 15px; background-color: #e9ecef; border-radius: 5px;">
                    <h3 style="margin-top: 0;">Recommended Actions:</h3>
                    <ul>
                        {self._get_recommended_actions(alert.alert_type)}
                    </ul>
                </div>
                
                <p style="margin-top: 20px; color: #6c757d; font-size: 12px;">
                    This alert was generated by the Smart Campus Network IDS.<br>
                    Please investigate immediately and take appropriate action.
                </p>
            </div>
        </body>
        </html>
        """
        
        return html_body
    
    def _get_recommended_actions(self, alert_type):
        """Get recommended actions based on alert type"""
        actions = {
            'DDOS_ATTACK': """
                <li>Implement rate limiting for the source IP</li>
                <li>Contact ISP to block traffic if necessary</li>
                <li>Monitor network performance and capacity</li>
                <li>Consider activating DDoS mitigation services</li>
            """,
            'PORT_SCAN': """
                <li>Block the source IP address</li>
                <li>Review firewall rules and close unnecessary ports</li>
                <li>Monitor for follow-up attacks</li>
                <li>Check system logs for any successful connections</li>
            """,
            'BRUTE_FORCE': """
                <li>Temporarily block the source IP address</li>
                <li>Review authentication logs</li>
                <li>Implement account lockout policies</li>
                <li>Consider implementing multi-factor authentication</li>
            """,
            'ANOMALY_DETECTED': """
                <li>Investigate the source of anomalous traffic</li>
                <li>Review recent network changes</li>
                <li>Check for malware or compromised systems</li>
                <li>Monitor for patterns in anomalous behavior</li>
            """
        }
        
        return actions.get(alert_type, "<li>Investigate the alert and take appropriate security measures</li>")
    
    def resolve_alert(self, alert_id, resolved_by):
        """Mark an alert as resolved"""
        try:
            alert = Alert.query.get(alert_id)
            if alert:
                alert.is_resolved = True
                alert.resolved_at = datetime.utcnow()
                alert.resolved_by = resolved_by
                db.session.commit()
                
                logger.info(f"Alert {alert_id} resolved by {resolved_by}")
                return True
            
        except Exception as e:
            logger.error(f"Error resolving alert: {e}")
            db.session.rollback()
        
        return False
    
    def get_active_alerts(self, limit=50):
        """Get active (unresolved) alerts"""
        return Alert.query.filter_by(is_resolved=False).order_by(Alert.timestamp.desc()).limit(limit).all()
    
    def get_alert_statistics(self):
        """Get alert statistics for dashboard"""
        try:
            total_alerts = Alert.query.count()
            active_alerts = Alert.query.filter_by(is_resolved=False).count()
            
            # Count by severity
            severity_counts = {}
            for severity in ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']:
                count = Alert.query.filter_by(severity=severity, is_resolved=False).count()
                severity_counts[severity] = count
            
            # Count by type
            type_counts = db.session.query(Alert.alert_type, db.func.count(Alert.id)).filter_by(is_resolved=False).group_by(Alert.alert_type).all()
            
            return {
                'total_alerts': total_alerts,
                'active_alerts': active_alerts,
                'severity_breakdown': severity_counts,
                'type_breakdown': dict(type_counts)
            }
            
        except Exception as e:
            logger.error(f"Error getting alert statistics: {e}")
            return {
                'total_alerts': 0,
                'active_alerts': 0,
                'severity_breakdown': {},
                'type_breakdown': {}
            }