import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, Progress, Table, Tag, Button, Space, Alert } from 'antd';
import {
  PlayCircleOutlined,
  PauseCircleOutlined,
  ReloadOutlined,
  WarningOutlined,
  ShieldOutlined,
  NetworkOutlined,
  BugOutlined
} from '@ant-design/icons';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import moment from 'moment';
import { apiService } from '../services/api';

const Dashboard = ({ socket }) => {
  const [systemMetrics, setSystemMetrics] = useState({
    cpu_usage: 0,
    memory_usage: 0,
    total_packets: 0,
    anomalous_packets: 0,
    active_alerts: 0
  });
  const [recentPackets, setRecentPackets] = useState([]);
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [trafficData, setTrafficData] = useState([]);
  const [isCapturing, setIsCapturing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
    
    if (socket) {
      socket.on('system_metrics', handleSystemMetrics);
      return () => socket.off('system_metrics', handleSystemMetrics);
    }
  }, [socket]);

  const handleSystemMetrics = (data) => {
    setSystemMetrics(data);
  };

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch system status
      const status = await apiService.getSystemStatus();
      setIsCapturing(status.packet_capture?.is_running || false);
      
      // Fetch recent packets
      const packets = await apiService.getPackets({ limit: 10 });
      setRecentPackets(packets);
      
      // Fetch recent alerts
      const alerts = await apiService.getAlerts({ active_only: true, limit: 5 });
      setRecentAlerts(alerts);
      
      // Fetch traffic analytics
      const traffic = await apiService.getTrafficAnalytics(6); // Last 6 hours
      setTrafficData(traffic.traffic_over_time || []);
      
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCaptureToggle = async () => {
    try {
      if (isCapturing) {
        await apiService.stopCapture();
        setIsCapturing(false);
      } else {
        await apiService.startCapture();
        setIsCapturing(true);
      }
    } catch (error) {
      console.error('Error toggling capture:', error);
    }
  };

  const packetColumns = [
    {
      title: 'Time',
      dataIndex: 'timestamp',
      key: 'timestamp',
      render: (timestamp) => moment(timestamp).format('HH:mm:ss'),
      width: 80,
    },
    {
      title: 'Source IP',
      dataIndex: 'src_ip',
      key: 'src_ip',
      width: 120,
    },
    {
      title: 'Destination IP',
      dataIndex: 'dst_ip',
      key: 'dst_ip',
      width: 120,
    },
    {
      title: 'Protocol',
      dataIndex: 'protocol',
      key: 'protocol',
      render: (protocol) => <Tag color="blue">{protocol}</Tag>,
      width: 80,
    },
    {
      title: 'Size',
      dataIndex: 'packet_size',
      key: 'packet_size',
      render: (size) => `${size}B`,
      width: 70,
    },
    {
      title: 'Status',
      dataIndex: 'is_anomaly',
      key: 'is_anomaly',
      render: (isAnomaly) => (
        <Tag color={isAnomaly ? 'red' : 'green'}>
          {isAnomaly ? 'Anomaly' : 'Normal'}
        </Tag>
      ),
      width: 80,
    },
  ];

  const alertColumns = [
    {
      title: 'Type',
      dataIndex: 'alert_type',
      key: 'alert_type',
      render: (type) => <Tag color="orange">{type.replace('_', ' ')}</Tag>,
    },
    {
      title: 'Severity',
      dataIndex: 'severity',
      key: 'severity',
      render: (severity) => {
        const colors = { LOW: 'green', MEDIUM: 'yellow', HIGH: 'orange', CRITICAL: 'red' };
        return <Tag color={colors[severity]}>{severity}</Tag>;
      },
    },
    {
      title: 'Source IP',
      dataIndex: 'source_ip',
      key: 'source_ip',
    },
    {
      title: 'Time',
      dataIndex: 'timestamp',
      key: 'timestamp',
      render: (timestamp) => moment(timestamp).fromNow(),
    },
  ];

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

  return (
    <div>
      {/* Header Controls */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={24}>
          <Card>
            <Space size="large">
              <Button
                type={isCapturing ? "danger" : "primary"}
                icon={isCapturing ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
                onClick={handleCaptureToggle}
                size="large"
              >
                {isCapturing ? 'Stop Capture' : 'Start Capture'}
              </Button>
              
              <Button
                icon={<ReloadOutlined />}
                onClick={fetchDashboardData}
                loading={loading}
              >
                Refresh
              </Button>
              
              <div className="real-time-indicator">
                <div className="real-time-dot" />
                Real-time Monitoring
              </div>
            </Space>
          </Card>
        </Col>
      </Row>

      {/* System Metrics */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="Total Packets (1h)"
              value={systemMetrics.total_packets}
              prefix={<NetworkOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="Anomalous Packets"
              value={systemMetrics.anomalous_packets}
              prefix={<BugOutlined />}
              valueStyle={{ color: '#fa8c16' }}
            />
          </Card>
        </Col>
        
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="Active Alerts"
              value={systemMetrics.active_alerts}
              prefix={<WarningOutlined />}
              valueStyle={{ color: systemMetrics.active_alerts > 0 ? '#ff4d4f' : '#52c41a' }}
            />
          </Card>
        </Col>
        
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="System Health"
              value={100 - Math.max(systemMetrics.cpu_usage, systemMetrics.memory_usage)}
              suffix="%"
              prefix={<ShieldOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
      </Row>

      {/* System Performance */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col xs={24} md={12}>
          <Card title="System Performance" size="small">
            <div style={{ marginBottom: 16 }}>
              <div style={{ marginBottom: 8 }}>CPU Usage</div>
              <Progress 
                percent={Math.round(systemMetrics.cpu_usage)} 
                status={systemMetrics.cpu_usage > 80 ? 'exception' : 'normal'}
                strokeColor={systemMetrics.cpu_usage > 80 ? '#ff4d4f' : '#52c41a'}
              />
            </div>
            <div>
              <div style={{ marginBottom: 8 }}>Memory Usage</div>
              <Progress 
                percent={Math.round(systemMetrics.memory_usage)} 
                status={systemMetrics.memory_usage > 80 ? 'exception' : 'normal'}
                strokeColor={systemMetrics.memory_usage > 80 ? '#ff4d4f' : '#52c41a'}
              />
            </div>
          </Card>
        </Col>
        
        <Col xs={24} md={12}>
          <Card title="Traffic Overview (6h)" size="small">
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trafficData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="hour" 
                    tickFormatter={(value) => moment(value).format('HH:mm')}
                  />
                  <YAxis />
                  <Tooltip 
                    labelFormatter={(value) => moment(value).format('MMM DD, HH:mm')}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="packet_count" 
                    stroke="#1890ff" 
                    strokeWidth={2}
                    name="Packets"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
      </Row>

      {/* Recent Activity */}
      <Row gutter={16}>
        <Col xs={24} lg={14}>
          <Card 
            title="Recent Network Packets" 
            size="small"
            extra={
              <div className="real-time-indicator">
                <div className="real-time-dot" />
                Live
              </div>
            }
          >
            <Table
              columns={packetColumns}
              dataSource={recentPackets}
              rowKey="id"
              size="small"
              pagination={false}
              scroll={{ y: 300 }}
              rowClassName={(record) => record.is_anomaly ? 'packet-row-anomaly' : ''}
            />
          </Card>
        </Col>
        
        <Col xs={24} lg={10}>
          <Card title="Active Alerts" size="small">
            {recentAlerts.length === 0 ? (
              <Alert
                message="No Active Alerts"
                description="System is operating normally"
                type="success"
                showIcon
              />
            ) : (
              <Table
                columns={alertColumns}
                dataSource={recentAlerts}
                rowKey="id"
                size="small"
                pagination={false}
                scroll={{ y: 300 }}
              />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;