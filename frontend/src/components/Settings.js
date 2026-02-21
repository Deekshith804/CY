import React, { useState, useEffect } from 'react';
import { Card, Form, Input, InputNumber, Switch, Button, Space, message, Divider, Row, Col, Alert } from 'antd';
import { SaveOutlined, ReloadOutlined, ExperimentOutlined } from '@ant-design/icons';
import { apiService } from '../services/api';

const Settings = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [trainingLoading, setTrainingLoading] = useState(false);
  const [systemStatus, setSystemStatus] = useState({});

  useEffect(() => {
    fetchSystemStatus();
  }, []);

  const fetchSystemStatus = async () => {
    try {
      const status = await apiService.getSystemStatus();
      setSystemStatus(status);
      
      // Set form values based on current configuration
      form.setFieldsValue({
        network_interface: 'eth0',
        failed_login_threshold: 5,
        ddos_threshold: 1000,
        port_scan_threshold: 20,
        email_alerts: true,
        sms_alerts: false,
        auto_block: false,
        ml_sensitivity: 0.1
      });
    } catch (error) {
      console.error('Error fetching system status:', error);
    }
  };

  const handleSaveSettings = async (values) => {
    try {
      setLoading(true);
      // In a real implementation, this would save settings to the backend
      console.log('Saving settings:', values);
      message.success('Settings saved successfully');
    } catch (error) {
      console.error('Error saving settings:', error);
      message.error('Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const handleTrainModel = async () => {
    try {
      setTrainingLoading(true);
      const result = await apiService.trainModel();
      message.success(result.message || 'Model trained successfully');
    } catch (error) {
      console.error('Error training model:', error);
      message.error('Failed to train model');
    } finally {
      setTrainingLoading(false);
    }
  };

  return (
    <div>
      <Row gutter={16}>
        <Col xs={24} lg={16}>
          <Card title="System Configuration" size="small">
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSaveSettings}
            >
              <Divider orientation="left">Network Settings</Divider>
              
              <Row gutter={16}>
                <Col xs={24} md={12}>
                  <Form.Item
                    label="Network Interface"
                    name="network_interface"
                    tooltip="Network interface to monitor (e.g., eth0, wlan0)"
                  >
                    <Input placeholder="eth0" />
                  </Form.Item>
                </Col>
                
                <Col xs={24} md={12}>
                  <Form.Item
                    label="Packet Buffer Size"
                    name="buffer_size"
                    tooltip="Number of packets to buffer in memory"
                  >
                    <InputNumber min={100} max={10000} placeholder="1000" style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
              </Row>

              <Divider orientation="left">Detection Thresholds</Divider>
              
              <Row gutter={16}>
                <Col xs={24} md={8}>
                  <Form.Item
                    label="Failed Login Threshold"
                    name="failed_login_threshold"
                    tooltip="Number of failed login attempts before triggering alert"
                  >
                    <InputNumber min={1} max={100} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                
                <Col xs={24} md={8}>
                  <Form.Item
                    label="DDoS Threshold (packets/min)"
                    name="ddos_threshold"
                    tooltip="Packets per minute threshold for DDoS detection"
                  >
                    <InputNumber min={100} max={10000} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                
                <Col xs={24} md={8}>
                  <Form.Item
                    label="Port Scan Threshold"
                    name="port_scan_threshold"
                    tooltip="Number of ports scanned before triggering alert"
                  >
                    <InputNumber min={5} max={100} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
              </Row>

              <Divider orientation="left">Machine Learning</Divider>
              
              <Row gutter={16}>
                <Col xs={24} md={12}>
                  <Form.Item
                    label="ML Model Sensitivity"
                    name="ml_sensitivity"
                    tooltip="Anomaly detection sensitivity (0.1 = strict, 0.3 = loose)"
                  >
                    <InputNumber 
                      min={0.05} 
                      max={0.5} 
                      step={0.05} 
                      style={{ width: '100%' }}
                      formatter={value => `${(value * 100).toFixed(0)}%`}
                      parser={value => value.replace('%', '') / 100}
                    />
                  </Form.Item>
                </Col>
                
                <Col xs={24} md={12}>
                  <Form.Item
                    label="Auto-Retrain Model"
                    name="auto_retrain"
                    valuePropName="checked"
                    tooltip="Automatically retrain model with new data"
                  >
                    <Switch />
                  </Form.Item>
                </Col>
              </Row>

              <Divider orientation="left">Alert Settings</Divider>
              
              <Row gutter={16}>
                <Col xs={24} md={8}>
                  <Form.Item
                    label="Email Alerts"
                    name="email_alerts"
                    valuePropName="checked"
                  >
                    <Switch />
                  </Form.Item>
                </Col>
                
                <Col xs={24} md={8}>
                  <Form.Item
                    label="SMS Alerts"
                    name="sms_alerts"
                    valuePropName="checked"
                  >
                    <Switch />
                  </Form.Item>
                </Col>
                
                <Col xs={24} md={8}>
                  <Form.Item
                    label="Auto-Block IPs"
                    name="auto_block"
                    valuePropName="checked"
                    tooltip="Automatically block suspicious IP addresses"
                  >
                    <Switch />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col xs={24} md={12}>
                  <Form.Item
                    label="Admin Email"
                    name="admin_email"
                    rules={[{ type: 'email', message: 'Please enter a valid email' }]}
                  >
                    <Input placeholder="admin@campus.edu" />
                  </Form.Item>
                </Col>
                
                <Col xs={24} md={12}>
                  <Form.Item
                    label="Admin Phone"
                    name="admin_phone"
                  >
                    <Input placeholder="+1234567890" />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item>
                <Space>
                  <Button 
                    type="primary" 
                    htmlType="submit" 
                    icon={<SaveOutlined />}
                    loading={loading}
                  >
                    Save Settings
                  </Button>
                  
                  <Button 
                    icon={<ReloadOutlined />}
                    onClick={fetchSystemStatus}
                  >
                    Reset to Defaults
                  </Button>
                </Space>
              </Form.Item>
            </Form>
          </Card>
        </Col>
        
        <Col xs={24} lg={8}>
          <Card title="System Status" size="small" style={{ marginBottom: 16 }}>
            <div style={{ marginBottom: 16 }}>
              <strong>Packet Capture:</strong>{' '}
              <span style={{ 
                color: systemStatus.packet_capture?.is_running ? '#52c41a' : '#ff4d4f' 
              }}>
                {systemStatus.packet_capture?.is_running ? 'Running' : 'Stopped'}
              </span>
            </div>
            
            <div style={{ marginBottom: 16 }}>
              <strong>ML Model:</strong>{' '}
              <span style={{ 
                color: systemStatus.ml_model?.is_trained ? '#52c41a' : '#fa8c16' 
              }}>
                {systemStatus.ml_model?.is_trained ? 'Trained' : 'Not Trained'}
              </span>
            </div>
            
            <div style={{ marginBottom: 16 }}>
              <strong>Active Alerts:</strong>{' '}
              <span style={{ 
                color: systemStatus.alerts?.active_alerts > 0 ? '#ff4d4f' : '#52c41a' 
              }}>
                {systemStatus.alerts?.active_alerts || 0}
              </span>
            </div>
            
            <div>
              <strong>Total Packets:</strong>{' '}
              {systemStatus.packet_capture?.packet_count || 0}
            </div>
          </Card>
          
          <Card title="Machine Learning Model" size="small" style={{ marginBottom: 16 }}>
            <Alert
              message="Model Training"
              description="Train the anomaly detection model with recent network data to improve accuracy."
              type="info"
              style={{ marginBottom: 16 }}
            />
            
            <div style={{ marginBottom: 16 }}>
              <strong>Model Type:</strong> {systemStatus.ml_model?.model_type || 'Isolation Forest'}
            </div>
            
            <div style={{ marginBottom: 16 }}>
              <strong>Features:</strong> {systemStatus.ml_model?.feature_count || 8}
            </div>
            
            <Button
              type="primary"
              icon={<ExperimentOutlined />}
              onClick={handleTrainModel}
              loading={trainingLoading}
              block
            >
              Train Model
            </Button>
          </Card>
          
          <Card title="Quick Actions" size="small">
            <Space direction="vertical" style={{ width: '100%' }}>
              <Button block>Export Configuration</Button>
              <Button block>Import Configuration</Button>
              <Button block>Download Logs</Button>
              <Button block danger>Reset System</Button>
            </Space>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Settings;