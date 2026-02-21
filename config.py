import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    # Database
    SQLALCHEMY_DATABASE_URI = os.getenv('DATABASE_URL', 'sqlite:///ids.db')
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # Security
    SECRET_KEY = os.getenv('SECRET_KEY', 'your-secret-key-change-in-production')
    
    # Email Configuration
    SMTP_SERVER = os.getenv('SMTP_SERVER', 'smtp.gmail.com')
    SMTP_PORT = int(os.getenv('SMTP_PORT', 587))
    EMAIL_USER = os.getenv('EMAIL_USER', '')
    EMAIL_PASSWORD = os.getenv('EMAIL_PASSWORD', '')
    
    # SMS Configuration (Twilio)
    TWILIO_ACCOUNT_SID = os.getenv('TWILIO_ACCOUNT_SID', '')
    TWILIO_AUTH_TOKEN = os.getenv('TWILIO_AUTH_TOKEN', '')
    TWILIO_PHONE_NUMBER = os.getenv('TWILIO_PHONE_NUMBER', '')
    
    # Admin Contacts
    ADMIN_EMAIL = os.getenv('ADMIN_EMAIL', 'admin@campus.edu')
    ADMIN_PHONE = os.getenv('ADMIN_PHONE', '+1234567890')
    
    # Detection Thresholds
    FAILED_LOGIN_THRESHOLD = int(os.getenv('FAILED_LOGIN_THRESHOLD', 5))
    DDOS_THRESHOLD = int(os.getenv('DDOS_THRESHOLD', 1000))  # packets per minute
    PORT_SCAN_THRESHOLD = int(os.getenv('PORT_SCAN_THRESHOLD', 20))  # ports per minute
    
    # Network Interface
    NETWORK_INTERFACE = os.getenv('NETWORK_INTERFACE', 'eth0')