import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

class ApiService {
  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: 10000,
    });

    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => {
        return response.data;
      },
      (error) => {
        console.error('API Error:', error.response?.data || error.message);
        return Promise.reject(error);
      }
    );
  }

  // System Status
  async getSystemStatus() {
    return this.client.get('/status');
  }

  // Packet Capture
  async startCapture() {
    return this.client.post('/capture/start');
  }

  async stopCapture() {
    return this.client.post('/capture/stop');
  }

  // Packets
  async getPackets(params = {}) {
    return this.client.get('/packets', { params });
  }

  // Alerts
  async getAlerts(params = {}) {
    return this.client.get('/alerts', { params });
  }

  async resolveAlert(alertId, resolvedBy = 'admin') {
    return this.client.post(`/alerts/${alertId}/resolve`, { resolved_by: resolvedBy });
  }

  // Analytics
  async getTrafficAnalytics(hours = 24) {
    return this.client.get('/analytics/traffic', { params: { hours } });
  }

  async getAttackAnalytics(hours = 24) {
    return this.client.get('/analytics/attacks', { params: { hours } });
  }

  // Model Training
  async trainModel() {
    return this.client.post('/model/train');
  }
}

export const apiService = new ApiService();