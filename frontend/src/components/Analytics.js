import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Select, DatePicker, Spin, Empty } from 'antd';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import moment from 'moment';
import { apiService } from '../services/api';

const { Option } = Select;
const { RangePicker } = DatePicker;

const Analytics = () => {
  const [loading, setLoading] = useState(false);
  const [timeRange, setTimeRange] = useState(24); // hours
  const [trafficData, setTrafficData] = useState([]);
  const [attackData, setAttackData] = useState([]);
  const [protocolData, setProtocolData] = useState([]);
  const [topSourceIPs, setTopSourceIPs] = useState([]);
  const [severityData, setSeverityData] = useState([]);

  useEffect(() => {
    fetchAnalyticsData();
  }, [timeRange]);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      
      // Fetch traffic analytics
      const traffic = await apiService.getTrafficAnalytics(timeRange);
      setTrafficData(traffic.traffic_over_time || []);
      setProtocolData(traffic.protocol_distribution || []);
      setTopSourceIPs(traffic.top_source_ips || []);
      
      // Fetch attack analytics
      const attacks = await apiService.getAttackAnalytics(timeRange);
      setAttackData(attacks.attacks_over_time || []);
      setSeverityData(attacks.severity_distribution || []);
      
    } catch (error) {
      console.error('Error fetching analytics data:', error);
    } finally {
      setLoading(false);
    }
  };

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];
  
  const SEVERITY_COLORS = {
    CRITICAL: '#ff4d4f',
    HIGH: '#fa8c16',
    MEDIUM: '#fadb14',
    LOW: '#52c41a'
  };

  const formatXAxisLabel = (tickItem) => {
    return moment(tickItem).format(timeRange <= 24 ? 'HH:mm' : 'MM/DD HH:mm');
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          backgroundColor: 'white',
          padding: '10px',
          border: '1px solid #ccc',
          borderRadius: '4px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
        }}>
          <p style={{ margin: 0, fontWeight: 'bold' }}>
            {moment(label).format('YYYY-MM-DD HH:mm')}
          </p>
          {payload.map((entry, index) => (
            <p key={index} style={{ margin: '4px 0', color: entry.color }}>
              {`${entry.name}: ${entry.value}`}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div>
      {/* Controls */}
      <Card style={{ marginBottom: 24 }}>
        <Row gutter={16} align="middle">
          <Col>
            <span style={{ marginRight: 8 }}>Time Range:</span>
            <Select
              value={timeRange}
              onChange={setTimeRange}
              style={{ width: 150 }}
            >
              <Option value={1}>Last Hour</Option>
              <Option value={6}>Last 6 Hours</Option>
              <Option value={24}>Last 24 Hours</Option>
              <Option value={72}>Last 3 Days</Option>
              <Option value={168}>Last Week</Option>
            </Select>
          </Col>
        </Row>
      </Card>

      <Spin spinning={loading}>
        {/* Traffic Analytics */}
        <Row gutter={16} style={{ marginBottom: 24 }}>
          <Col xs={24} lg={16}>
            <Card title="Network Traffic Over Time" size="small">
              {trafficData.length > 0 ? (
                <div style={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trafficData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="hour" 
                        tickFormatter={formatXAxisLabel}
                      />
                      <YAxis />
                      <Tooltip content={<CustomTooltip />} />
                      <Area 
                        type="monotone" 
                        dataKey="packet_count" 
                        stroke="#1890ff" 
                        fill="#1890ff"
                        fillOpacity={0.3}
                        name="Packets"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <Empty description="No traffic data available" />
              )}
            </Card>
          </Col>
          
          <Col xs={24} lg={8}>
            <Card title="Protocol Distribution" size="small">
              {protocolData.length > 0 ? (
                <div style={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={protocolData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="count"
                      >
                        {protocolData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <Empty description="No protocol data available" />
              )}
            </Card>
          </Col>
        </Row>

        {/* Attack Analytics */}
        <Row gutter={16} style={{ marginBottom: 24 }}>
          <Col xs={24} lg={16}>
            <Card title="Security Attacks Over Time" size="small">
              {attackData.length > 0 ? (
                <div style={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={attackData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="hour" 
                        tickFormatter={formatXAxisLabel}
                      />
                      <YAxis />
                      <Tooltip content={<CustomTooltip />} />
                      <Line 
                        type="monotone" 
                        dataKey="count" 
                        stroke="#ff4d4f" 
                        strokeWidth={2}
                        name="Attacks"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <Empty description="No attack data available" />
              )}
            </Card>
          </Col>
          
          <Col xs={24} lg={8}>
            <Card title="Alert Severity Distribution" size="small">
              {severityData.length > 0 ? (
                <div style={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={severityData} layout="horizontal">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis dataKey="severity" type="category" width={80} />
                      <Tooltip />
                      <Bar 
                        dataKey="count" 
                        fill={(entry) => SEVERITY_COLORS[entry.severity] || '#8884d8'}
                      >
                        {severityData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={SEVERITY_COLORS[entry.severity] || '#8884d8'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <Empty description="No severity data available" />
              )}
            </Card>
          </Col>
        </Row>

        {/* Top Source IPs and Traffic Patterns */}
        <Row gutter={16}>
          <Col xs={24} lg={12}>
            <Card title="Top Source IP Addresses" size="small">
              {topSourceIPs.length > 0 ? (
                <div style={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topSourceIPs.slice(0, 10)}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="ip" 
                        angle={-45}
                        textAnchor="end"
                        height={80}
                      />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="packet_count" fill="#52c41a" name="Packets" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <Empty description="No source IP data available" />
              )}
            </Card>
          </Col>
          
          <Col xs={24} lg={12}>
            <Card title="Traffic vs Anomalies" size="small">
              {trafficData.length > 0 ? (
                <div style={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trafficData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="hour" 
                        tickFormatter={formatXAxisLabel}
                      />
                      <YAxis />
                      <Tooltip content={<CustomTooltip />} />
                      <Line 
                        type="monotone" 
                        dataKey="packet_count" 
                        stroke="#1890ff" 
                        strokeWidth={2}
                        name="Total Packets"
                      />
                      <Line 
                        type="monotone" 
                        dataKey="anomalous_packets" 
                        stroke="#ff4d4f" 
                        strokeWidth={2}
                        name="Anomalous Packets"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <Empty description="No traffic comparison data available" />
              )}
            </Card>
          </Col>
        </Row>
      </Spin>
    </div>
  );
};

export default Analytics;