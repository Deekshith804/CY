import React, { useState, useEffect } from 'react';
import { Card, Table, Tag, Button, Space, Modal, Input, Select, DatePicker, Row, Col, Statistic, message } from 'antd';
import {
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  ReloadOutlined,
  FilterOutlined
} from '@ant-design/icons';
import moment from 'moment';
import { apiService } from '../services/api';

const { RangePicker } = DatePicker;
const { Option } = Select;

const AlertsPage = ({ socket }) => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [resolveModalVisible, setResolveModalVisible] = useState(false);
  const [filters, setFilters] = useState({
    severity: null,
    alert_type: null,
    status: 'active',
    date_range: null
  });
  const [alertStats, setAlertStats] = useState({
    total: 0,
    active: 0,
    resolved: 0,
    critical: 0
  });

  useEffect(() => {
    fetchAlerts();
    
    if (socket) {
      socket.on('new_alert', handleNewAlert);
      return () => socket.off('new_alert', handleNewAlert);
    }
  }, [socket, filters]);

  const handleNewAlert = (newAlert) => {
    setAlerts(prev => [newAlert, ...prev]);
    updateAlertStats();
  };

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const params = {
        active_only: filters.status === 'active',
        limit: 100
      };
      
      const alertsData = await apiService.getAlerts(params);
      setAlerts(alertsData);
      updateAlertStats(alertsData);
    } catch (error) {
      console.error('Error fetching alerts:', error);
      message.error('Failed to fetch alerts');
    } finally {
      setLoading(false);
    }
  };

  const updateAlertStats = (alertsData = alerts) => {
    const stats = {
      total: alertsData.length,
      active: alertsData.filter(a => !a.is_resolved).length,
      resolved: alertsData.filter(a => a.is_resolved).length,
      critical: alertsData.filter(a => a.severity === 'CRITICAL' && !a.is_resolved).length
    };
    setAlertStats(stats);
  };

  const handleResolveAlert = async (alert) => {
    setSelectedAlert(alert);
    setResolveModalVisible(true);
  };

  const confirmResolveAlert = async () => {
    try {
      await apiService.resolveAlert(selectedAlert.id, 'admin');
      message.success('Alert resolved successfully');
      setResolveModalVisible(false);
      setSelectedAlert(null);
      fetchAlerts();
    } catch (error) {
      console.error('Error resolving alert:', error);
      message.error('Failed to resolve alert');
    }
  };

  const getSeverityColor = (severity) => {
    const colors = {
      LOW: 'green',
      MEDIUM: 'yellow',
      HIGH: 'orange',
      CRITICAL: 'red'
    };
    return colors[severity] || 'default';
  };

  const getAlertTypeColor = (type) => {
    const colors = {
      DDOS_ATTACK: 'red',
      PORT_SCAN: 'orange',
      BRUTE_FORCE: 'volcano',
      ANOMALY_DETECTED: 'purple'
    };
    return colors[type] || 'blue';
  };

  const columns = [
    {
      title: 'Timestamp',
      dataIndex: 'timestamp',
      key: 'timestamp',
      render: (timestamp) => moment(timestamp).format('YYYY-MM-DD HH:mm:ss'),
      sorter: (a, b) => moment(a.timestamp).unix() - moment(b.timestamp).unix(),
      defaultSortOrder: 'descend',
      width: 160,
    },
    {
      title: 'Type',
      dataIndex: 'alert_type',
      key: 'alert_type',
      render: (type) => (
        <Tag color={getAlertTypeColor(type)}>
          {type.replace('_', ' ')}
        </Tag>
      ),
      filters: [
        { text: 'DDoS Attack', value: 'DDOS_ATTACK' },
        { text: 'Port Scan', value: 'PORT_SCAN' },
        { text: 'Brute Force', value: 'BRUTE_FORCE' },
        { text: 'Anomaly Detected', value: 'ANOMALY_DETECTED' },
      ],
      onFilter: (value, record) => record.alert_type === value,
      width: 140,
    },
    {
      title: 'Severity',
      dataIndex: 'severity',
      key: 'severity',
      render: (severity) => (
        <Tag color={getSeverityColor(severity)}>
          {severity}
        </Tag>
      ),
      filters: [
        { text: 'Critical', value: 'CRITICAL' },
        { text: 'High', value: 'HIGH' },
        { text: 'Medium', value: 'MEDIUM' },
        { text: 'Low', value: 'LOW' },
      ],
      onFilter: (value, record) => record.severity === value,
      sorter: (a, b) => {
        const severityOrder = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
        return severityOrder[a.severity] - severityOrder[b.severity];
      },
      width: 100,
    },
    {
      title: 'Source IP',
      dataIndex: 'source_ip',
      key: 'source_ip',
      width: 120,
    },
    {
      title: 'Target IP',
      dataIndex: 'target_ip',
      key: 'target_ip',
      render: (ip) => ip || '-',
      width: 120,
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: 'Status',
      dataIndex: 'is_resolved',
      key: 'is_resolved',
      render: (isResolved, record) => (
        <Tag color={isResolved ? 'green' : 'red'}>
          {isResolved ? 'Resolved' : 'Active'}
        </Tag>
      ),
      filters: [
        { text: 'Active', value: false },
        { text: 'Resolved', value: true },
      ],
      onFilter: (value, record) => record.is_resolved === value,
      width: 100,
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space size="small">
          {!record.is_resolved && (
            <Button
              type="primary"
              size="small"
              icon={<CheckCircleOutlined />}
              onClick={() => handleResolveAlert(record)}
            >
              Resolve
            </Button>
          )}
        </Space>
      ),
      width: 100,
    },
  ];

  return (
    <div>
      {/* Alert Statistics */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={6}>
          <Card>
            <Statistic
              title="Total Alerts"
              value={alertStats.total}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card>
            <Statistic
              title="Active Alerts"
              value={alertStats.active}
              valueStyle={{ color: alertStats.active > 0 ? '#ff4d4f' : '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card>
            <Statistic
              title="Resolved Alerts"
              value={alertStats.resolved}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card>
            <Statistic
              title="Critical Alerts"
              value={alertStats.critical}
              valueStyle={{ color: alertStats.critical > 0 ? '#ff4d4f' : '#52c41a' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Filters and Controls */}
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16} align="middle">
          <Col xs={24} sm={6}>
            <Select
              placeholder="Filter by Status"
              style={{ width: '100%' }}
              value={filters.status}
              onChange={(value) => setFilters({ ...filters, status: value })}
            >
              <Option value="active">Active Only</Option>
              <Option value="all">All Alerts</Option>
              <Option value="resolved">Resolved Only</Option>
            </Select>
          </Col>
          
          <Col xs={24} sm={6}>
            <Select
              placeholder="Filter by Severity"
              style={{ width: '100%' }}
              value={filters.severity}
              onChange={(value) => setFilters({ ...filters, severity: value })}
              allowClear
            >
              <Option value="CRITICAL">Critical</Option>
              <Option value="HIGH">High</Option>
              <Option value="MEDIUM">Medium</Option>
              <Option value="LOW">Low</Option>
            </Select>
          </Col>
          
          <Col xs={24} sm={6}>
            <Select
              placeholder="Filter by Type"
              style={{ width: '100%' }}
              value={filters.alert_type}
              onChange={(value) => setFilters({ ...filters, alert_type: value })}
              allowClear
            >
              <Option value="DDOS_ATTACK">DDoS Attack</Option>
              <Option value="PORT_SCAN">Port Scan</Option>
              <Option value="BRUTE_FORCE">Brute Force</Option>
              <Option value="ANOMALY_DETECTED">Anomaly Detected</Option>
            </Select>
          </Col>
          
          <Col xs={24} sm={6}>
            <Space>
              <Button
                icon={<ReloadOutlined />}
                onClick={fetchAlerts}
                loading={loading}
              >
                Refresh
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* Alerts Table */}
      <Card title="Security Alerts" size="small">
        <Table
          columns={columns}
          dataSource={alerts}
          rowKey="id"
          loading={loading}
          pagination={{
            pageSize: 20,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} alerts`,
          }}
          scroll={{ x: 1200 }}
          rowClassName={(record) => {
            if (record.severity === 'CRITICAL' && !record.is_resolved) {
              return 'alert-critical';
            }
            if (record.severity === 'HIGH' && !record.is_resolved) {
              return 'alert-high';
            }
            return '';
          }}
        />
      </Card>

      {/* Resolve Alert Modal */}
      <Modal
        title="Resolve Alert"
        open={resolveModalVisible}
        onOk={confirmResolveAlert}
        onCancel={() => {
          setResolveModalVisible(false);
          setSelectedAlert(null);
        }}
        okText="Resolve"
        cancelText="Cancel"
      >
        {selectedAlert && (
          <div>
            <p><strong>Alert Type:</strong> {selectedAlert.alert_type.replace('_', ' ')}</p>
            <p><strong>Severity:</strong> {selectedAlert.severity}</p>
            <p><strong>Source IP:</strong> {selectedAlert.source_ip}</p>
            <p><strong>Description:</strong> {selectedAlert.description}</p>
            <p><strong>Timestamp:</strong> {moment(selectedAlert.timestamp).format('YYYY-MM-DD HH:mm:ss')}</p>
            
            <p style={{ marginTop: 16 }}>
              Are you sure you want to mark this alert as resolved?
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AlertsPage;