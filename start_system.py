#!/usr/bin/env python3
"""
Smart Campus IDS System Startup Script
"""

import os
import sys
import subprocess
import time
import signal
import threading
from pathlib import Path

def check_dependencies():
    """Check if all required dependencies are installed"""
    print("Checking dependencies...")
    
    required_packages = [
        'flask', 'flask-sqlalchemy', 'flask-socketio', 'flask-cors',
        'scapy', 'scikit-learn', 'pandas', 'numpy', 'psutil'
    ]
    
    missing_packages = []
    
    for package in required_packages:
        try:
            __import__(package.replace('-', '_'))
        except ImportError:
            missing_packages.append(package)
    
    if missing_packages:
        print(f"Missing packages: {', '.join(missing_packages)}")
        print("Please install them using: pip install -r requirements.txt")
        return False
    
    print("✓ All dependencies are installed")
    return True

def check_permissions():
    """Check if running with appropriate permissions for packet capture"""
    if os.name == 'nt':  # Windows
        print("✓ Running on Windows - packet capture permissions should be available")
        return True
    else:  # Unix-like systems
        if os.geteuid() == 0:
            print("✓ Running with root privileges")
            return True
        else:
            print("⚠ Warning: Not running as root. Packet capture may not work.")
            print("Consider running with: sudo python start_system.py")
            return True  # Continue anyway, let user decide

def initialize_database():
    """Initialize the database with sample data"""
    print("Initializing database...")
    try:
        result = subprocess.run([sys.executable, 'init_db.py'], 
                              capture_output=True, text=True, check=True)
        print("✓ Database initialized successfully")
        return True
    except subprocess.CalledProcessError as e:
        print(f"✗ Database initialization failed: {e}")
        print(f"Error output: {e.stderr}")
        return False

def start_backend():
    """Start the Flask backend server"""
    print("Starting backend server...")
    
    # Set environment variables
    env = os.environ.copy()
    env['FLASK_APP'] = 'app.py'
    env['FLASK_ENV'] = 'development'
    
    try:
        backend_process = subprocess.Popen([sys.executable, 'app.py'], env=env)
        print("✓ Backend server started (PID: {})".format(backend_process.pid))
        return backend_process
    except Exception as e:
        print(f"✗ Failed to start backend: {e}")
        return None

def start_frontend():
    """Start the React frontend development server"""
    print("Starting frontend development server...")
    
    frontend_dir = Path('frontend')
    if not frontend_dir.exists():
        print("✗ Frontend directory not found")
        return None
    
    # Check if node_modules exists
    node_modules = frontend_dir / 'node_modules'
    if not node_modules.exists():
        print("Installing frontend dependencies...")
        try:
            subprocess.run(['npm', 'install'], cwd=frontend_dir, check=True)
            print("✓ Frontend dependencies installed")
        except subprocess.CalledProcessError as e:
            print(f"✗ Failed to install frontend dependencies: {e}")
            return None
    
    try:
        frontend_process = subprocess.Popen(['npm', 'start'], cwd=frontend_dir)
        print("✓ Frontend server started (PID: {})".format(frontend_process.pid))
        return frontend_process
    except Exception as e:
        print(f"✗ Failed to start frontend: {e}")
        return None

def wait_for_services():
    """Wait for services to be ready"""
    print("Waiting for services to start...")
    time.sleep(5)
    
    # Check if backend is responding
    try:
        import requests
        response = requests.get('http://localhost:5000/api/status', timeout=10)
        if response.status_code == 200:
            print("✓ Backend is responding")
        else:
            print("⚠ Backend may not be fully ready")
    except Exception as e:
        print(f"⚠ Could not verify backend status: {e}")
    
    print("✓ System startup complete!")
    print("\n" + "="*50)
    print("Smart Campus IDS is now running!")
    print("="*50)
    print("Backend API: http://localhost:5000")
    print("Frontend Dashboard: http://localhost:3000")
    print("="*50)
    print("\nPress Ctrl+C to stop all services")

def signal_handler(signum, frame, processes):
    """Handle shutdown signals"""
    print("\n\nShutting down Smart Campus IDS...")
    
    for process_name, process in processes.items():
        if process and process.poll() is None:
            print(f"Stopping {process_name}...")
            process.terminate()
            try:
                process.wait(timeout=5)
                print(f"✓ {process_name} stopped")
            except subprocess.TimeoutExpired:
                print(f"⚠ Force killing {process_name}...")
                process.kill()
    
    print("✓ All services stopped")
    sys.exit(0)

def main():
    """Main startup function"""
    print("="*50)
    print("Smart Campus Network IDS - System Startup")
    print("="*50)
    
    # Check dependencies
    if not check_dependencies():
        sys.exit(1)
    
    # Check permissions
    check_permissions()
    
    # Initialize database
    if not initialize_database():
        print("Database initialization failed. Continue anyway? (y/n): ", end='')
        if input().lower() != 'y':
            sys.exit(1)
    
    processes = {}
    
    # Start backend
    backend_process = start_backend()
    if backend_process:
        processes['backend'] = backend_process
    else:
        print("Failed to start backend. Exiting.")
        sys.exit(1)
    
    # Start frontend
    frontend_process = start_frontend()
    if frontend_process:
        processes['frontend'] = frontend_process
    else:
        print("Frontend failed to start, but backend is running.")
        print("You can access the API at http://localhost:5000")
    
    # Set up signal handlers
    signal.signal(signal.SIGINT, lambda s, f: signal_handler(s, f, processes))
    signal.signal(signal.SIGTERM, lambda s, f: signal_handler(s, f, processes))
    
    # Wait for services and show status
    wait_for_services()
    
    # Keep the script running
    try:
        while True:
            time.sleep(1)
            # Check if processes are still running
            for process_name, process in processes.items():
                if process and process.poll() is not None:
                    print(f"⚠ {process_name} has stopped unexpectedly")
    except KeyboardInterrupt:
        signal_handler(signal.SIGINT, None, processes)

if __name__ == '__main__':
    main()