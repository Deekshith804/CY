import React, { useState, useEffect } from 'react';
import { Card, Table, Tag, Input, Select, DatePicker, Row, Col, Statistic, Button, Space } from 'antd';
import { SearchOutlined, ReloadOutlined, DownloadOutlined } from '@ant-design/icons';
import moment from 'moment';
import { apiService } from '../services/api';

const { RangePicker } = DatePicker;
const { Option } = Select;
const { Search } = Input;

const NetworkTraffic = ({ socket }) => {
  const [packets, setPackets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    search: '',
    protocol: null,
    anomaly_only: false,
    date_range: null
  });
  const [trafficStats, setTrafficStats] = useState({
    total_packets: 0,
    anomalous_packets: 0,
    total_bytes: 0,
    unique_ips: 0
  });
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 50,
    total: 0
  });

  useEffect(() => {
    fetchPackets();
    
    if (socket) {
      socket.on('new_packet', handleNewPacket);
      return () => socket.off('new_packet', handleNewPacket);
    }
  }, [socket, filters, pagination.current, pagination.pageSize]);

  const handleNewPacket = (newPacket) => {
    if (pagination.current === 1) {
      setPackets(prev => [newPacket, ...prev.slice(0, pagination.pageSize - 1)]);
    }
    updateTrafficStats();
  };

  const fetchPackets = async () => {
    try {
      setLoading(true);
      const params = {
        limit: pagination.pageSize,
        offset: (pagination.current - 1) * pagination.pageSize
      };
      
      const packetsData = await apiService.getPackets(params);
      setPackets(packetsData);
      updateTrafficStats(packetsData);
    } catch (error) {
      console.error('Error fetching packets:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateTrafficStats = (packetsData = packets) => {
    const stats = {
      total_packets: packetsData.length,
      anomalous_packets: packetsData.filter(p => p.is_anomaly).length,
      total_bytes: packetsData.reduce((sum, p) => sum + p.packet_size, 0),
      unique_ips: new Set([...packetsData.map(p => p.src_ip), ...packetsData.map(p => p.dst_ip)]).size
    };
    setTrafficStats(stats);
  };

  const handleTableChange = (paginationInfo, filters, sorter) => {
    setPagination({
      ...pagination,
      current: paginationInfo.current,
      pageSize: paginationInfo.pageSize
    });
  };

  const getProtocolColor = (protocol) => {
    const colors = {
      TCP: 'blue',
      UDP: 'green',
      ICMP: 'orange',
      OTHER: 'default'
    };
    return colors[protocol] || 'default';
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const columns = [
    {
      title: 'Timestamp',
      dataIndex: 'timestamp',
      key: 'timestamp',
      render: (timestamp) => moment(timestamp).format('HH:mm:ss.SSS'),
      sorter: (a, b) => moment(a.timestamp).unix() - moment(b.timestamp).unix(),
      defaultSortOrder: 'descend',
      width: 120,
    },
    {
      title: 'Source IP',
      dataIndex: 'src_ip',
      key: 'src_ip',
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
        <div style={{ padding: 8 }}>
          <Input
            placeholder="Search Source IP"
            value={selectedKeys[0]}
            onChange={e => setSelectedKeys(e.target.value ? [e.target.value] : [])}
            onPressEnter={() => confirm()}
            style={{ width: 188, marginBottom: 8, display: 'block' }}
          />
          <Space>
            <Button
              type="primary"
              onClick={() => confirm()}
              icon={<SearchOutlined />}
              size="small"
              style={{ width: 90 }}
            >
              Search
            </Button>
            <Button onClick={() => clearFilters()} size="small" style={{ width: 90 }}>
              Reset
            </Button>
          </Space>
        </div>
      ),
      filterIcon: filtered => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
      onFilter: (value, record) => record.src_ip.toLowerCase().includes(value.toLowerCase()),
      width: 140,
    },
    {
      title: 'Source Port',
      dataIndex: 'src_port',
      key: 'src_port',
      render: (port) => port || '-',
      width: 100,
    },
    {
      title: 'Destination IP',
      dataIndex: 'dst_ip',
      key: 'dst_ip',
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
        <div style={{ padding: 8 }}>
          <Input
            placeholder="Search Dest IP"
            value={selectedKeys[0]}
            onChange={e => setSelectedKeys(e.target.value ? [e.target.value] : [])}
            onPressEnter={() => confirm()}
            style={{ width: 188, marginBottom: 8, display: 'block' }}
          />
          <Space>
            <Button
              type="primary"
              onClick={() => confirm()}
              icon={<SearchOutlined />}
              size="small"
              style={{ width: 90 }}
            >
              Search
            </Button>
            <Button onClick={() => clearFilters()} size="small" style={{ width: 90 }}>
              Reset
            </Button>
          </Space>
        </div>
      ),
      filterIcon: filtered => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
      onFilter: (value, record) => record.dst_ip.toLowerCase().includes(value.toLowerCase()),
      width: 140,
    },
    {
      title: 'Dest Port',
      dataIndex: 'dst_port',
      key: 'dst_port',
      render: (port) => port || '-',
      width: 100,
    },
    {
      title: 'Protocol',
      dataIndex: 'protocol',
      key: 'protocol',
      render: (protocol) => (
        <Tag color={getProtocolColor(protocol)}>
          {protocol}
        </Tag>
      ),
      filters: [
        { text: 'TCP', value: 'TCP' },
        { text: 'UDP', value: 'UDP' },
        { text: 'ICMP', value: 'ICMP' },
        { text: 'OTHER', value: 'OTHER' },
      ],
      onFilter: (value, record) => record.protocol === value,
      width: 90,
    },
    {
      title: 'Size',
      dataIndex: 'packet_size',
      key: 'packet_size',
      render: (size) => formatBytes(size),
      sorter: (a, b) => a.packet_size - b.packet_size,
      width: 80,
    },
    {
      title: 'Anomaly Score',
      dataIndex: 'anomaly_score',
      key: 'anomaly_score',
      render: (score) => score ? (score * 100).toFixed(1) + '%' : '-',
      sorter: (a, b) => (a.anomaly_score || 0) - (b.anomaly_score || 0),
      width: 120,
    },
    {
      title: 'Status',
      dataIndex: 'is_anomaly',
      key: 'is_anomaly',
      render: (isAnomaly, record) => (
        <Tag color={isAnomaly ? 'red' : 'green'}>
          {isAnomaly ? 'Anomaly' : 'Normal'}
        </Tag>
      ),
      filters: [
        { text: 'Normal', value: false },
        { text: 'Anomaly', value: true },
      ],
      onFilter: (value, record) => record.is_anomaly === value,
      width: 90,
    },
  ];

  return (
    <div>
      {/* Traffic Statistics */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={6}>
          <Card>
            <Statistic
              title="Total Packets"
              value={trafficStats.total_packets}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card>
            <Statistic
              title="Anomalous Packets"
              value={trafficStats.anomalous_packets}
              valueStyle={{ color: trafficStats.anomalous_packets > 0 ? '#ff4d4f' : '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card>
            <Statistic
              title="Total Traffic"
              value={formatBytes(trafficStats.total_bytes)}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card>
            <Statistic
              title="Unique IPs"
              value={trafficStats.unique_ips}
              valueStyle={{ color: '#fa8c16' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Filters and Controls */}
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16} align="middle">
          <Col xs={24} sm={8}>
            <Search
              placeholder="Search by IP address"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              onSearch={fetchPackets}
              enterButton
            />
          </Col>
          
          <Col xs={24} sm={4}>
            <Select
              placeholder="Protocol"
              style={{ width: '100%' }}
              value={filters.protocol}
              onChange={(value) => setFilters({ ...filters, protocol: value })}
              allowClear
            >
              <Option value="TCP">TCP</Option>
              <Option value="UDP">UDP</Option>
              <Option value="ICMP">ICMP</Option>
              <Option value="OTHER">OTHER</Option>
            </Select>
          </Col>
          
          <Col xs={24} sm={6}>
            <RangePicker
              style={{ width: '100%' }}
              value={filters.date_range}
              onChange={(dates) => setFilters({ ...filters, date_range: dates })}
              showTime
            />
          </Col>
          
          <Col xs={24} sm={6}>
            <Space>
              <Button
                icon={<ReloadOutlined />}
                onClick={fetchPackets}
                loading={loading}
              >
                Refresh
              </Button>
              <Button
                icon={<DownloadOutlined />}
                onClick={() => {
                  // Export functionality would go here
                  console.log('Export packets');
                }}
              >
                Export
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* Network Traffic Table */}
      <Card 
        title="Network Traffic" 
        size="small"
        extra={
          <div className="real-time-indicator">
            <div className="real-time-dot" />
            Live Traffic
          </div>
        }
      >
        <Table
          columns={columns}
          dataSource={packets}
          rowKey="id"
          loading={loading}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} packets`,
            pageSizeOptions: ['20', '50', '100', '200'],
          }}
          onChange={handleTableChange}
          scroll={{ x: 1200 }}
          rowClassName={(record) => record.is_anomaly ? 'packet-row-anomaly' : ''}
          size="small"
        />
      </Card>
    </div>
  );
};

export default NetworkTraffic;