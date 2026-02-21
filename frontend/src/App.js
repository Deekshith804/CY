import React, { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Layout, Menu, Badge, notification } from 'antd';
import {
  DashboardOutlined,
  AlertOutlined,
  NetworkOutlined,
  BarChartOutlined,
  SettingOutlined,
  ShieldOutlined
} from '@ant-design/icons';
import io from 'socket.io-client';

import Dashboard from './components/Dashboard';
import AlertsPage from './components/AlertsPage';
import NetworkTraffic from './components/NetworkTraffic';
import Analytics from './components/Analytics';
import Settings from './components/Settings';
import { apiService } from './services/api';

const { Header, Sider, Content } = Layout;

function App() {
  const [collapsed, setCollapsed] = useState(false);
  const [activeAlerts, setActiveAlerts] = useState(0);
  const [systemStatus, setSystemStatus] = useState('stopped');
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    // Initialize socket connection
    const newSocket = io('http://localhost:5000');
    setSocket(newSocket);

    // Listen for real-time updates
    newSocket.on('connect', () => {
      console.log('Connected to IDS system');
    });

    newSocket.on('system_metrics', (data) => {
      setActiveAlerts(data.active_alerts);
    });

    newSocket.on('new_alert', (alert) => {
      notification.error({
        message: `New ${alert.severity} Alert`,
        description: alert.description,
        duration: 0,
      });
    });

    // Fetch initial system status
    fetchSystemStatus();

    return () => {
      newSocket.close();
    };
  }, []);

  const fetchSystemStatus = async () => {
    try {
      const response = await apiService.getSystemStatus();
      setSystemStatus(response.packet_capture?.is_running ? 'running' : 'stopped');
      setActiveAlerts(response.alerts?.active_alerts || 0);
    } catch (error) {
      console.error('Error fetching system status:', error);
    }
  };

  const menuItems = [
    {
      key: '/',
      icon: <DashboardOutlined />,
      label: 'Dashboard',
    },
    {
      key: '/alerts',
      icon: (
        <Badge count={activeAlerts} size="small">
          <AlertOutlined />
        </Badge>
      ),
      label: 'Alerts',
    },
    {
      key: '/network',
      icon: <NetworkOutlined />,
      label: 'Network Traffic',
    },
    {
      key: '/analytics',
      icon: <BarChartOutlined />,
      label: 'Analytics',
    },
    {
      key: '/settings',
      icon: <SettingOutlined />,
      label: 'Settings',
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        theme="dark"
        width={250}
      >
        <div style={{ 
          height: 64, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          color: 'white',
          fontSize: '18px',
          fontWeight: 'bold'
        }}>
          <ShieldOutlined style={{ marginRight: 8 }} />
          {!collapsed && 'Campus IDS'}
        </div>
        
        <Menu
          theme="dark"
          mode="inline"
          defaultSelectedKeys={['/']}
          items={menuItems}
          onClick={({ key }) => {
            window.location.pathname = key;
          }}
        />
      </Sider>

      <Layout>
        <Header style={{ 
          background: '#fff', 
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
        }}>
          <h2 style={{ margin: 0, color: '#1890ff' }}>
            Smart Campus Network IDS
          </h2>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div className={`status-indicator ${systemStatus === 'running' ? 'status-running' : 'status-stopped'}`}>
              <div className={systemStatus === 'running' ? 'real-time-dot' : ''} />
              System {systemStatus === 'running' ? 'Active' : 'Inactive'}
            </div>
            
            {activeAlerts > 0 && (
              <Badge count={activeAlerts} style={{ backgroundColor: '#ff4d4f' }}>
                <AlertOutlined style={{ fontSize: 18, color: '#ff4d4f' }} />
              </Badge>
            )}
          </div>
        </Header>

        <Content style={{ margin: '24px', minHeight: 'calc(100vh - 112px)' }}>
          <Routes>
            <Route path="/" element={<Dashboard socket={socket} />} />
            <Route path="/alerts" element={<AlertsPage socket={socket} />} />
            <Route path="/network" element={<NetworkTraffic socket={socket} />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </Content>
      </Layout>
    </Layout>
  );
}

export default App;