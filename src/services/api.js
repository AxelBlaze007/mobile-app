import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { useAuthStore } from '../store/authStore';

// Replace with your actual computer's IP address
const API_BASE_URL = 'http://192.168.1.2:5000';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  }
});

// Request interceptor to add auth token
api.interceptors.request.use(
  async (config) => {
    const token = await SecureStore.getItemAsync('userToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      const { logout } = useAuthStore.getState();
      await logout();
    }
    return Promise.reject(error);
  }
);

// Auth API calls
export const authAPI = {
  login: async (email, password, role) => {
    const response = await api.post('/login', { email, password, role });
    return response.data;
  },

  signup: async (userData) => {
    const response = await api.post('/signup', userData);
    return response.data;
  },

  verifyToken: async () => {
    const response = await api.get('/verify-token');
    return response.data;
  }
};

// Employee API calls
export const employeeAPI = {
  getAllEmployees: async () => {
    const response = await api.get('/employees');
    return response.data;
  },

  createEmployee: async (employeeData) => {
    const response = await api.post('/employees', employeeData);
    return response.data;
  },

  updateEmployee: async (employeeId, employeeData) => {
    const response = await api.put(`/employees/${employeeId}`, employeeData);
    return response.data;
  },

  deleteEmployee: async (employeeId) => {
    const response = await api.delete(`/employees/${employeeId}`);
    return response.data;
  },

  changePassword: async (employeeId, passwordData) => {
    const response = await api.put(`/employees/${employeeId}/password`, passwordData);
    return response.data;
  }
};

// Face recognition API calls (existing endpoints)
export const faceAPI = {
  addFace: async (formData) => {
    // Create a new axios instance without the default Content-Type header for FormData
    const response = await api.post('/add_face', formData, {
      headers: {
        'Content-Type': undefined, // Let axios set it automatically with boundary
      },
      transformRequest: [function (data) {
        return data; // Don't transform FormData
      }]
    });
    return response.data;
  },

  matchFace: async (formData) => {
    // Create a new axios instance without the default Content-Type header for FormData
    const response = await api.post('/face_match', formData, {
      headers: {
        'Content-Type': undefined, // Let axios set it automatically with boundary
      },
      transformRequest: [function (data) {
        return data; // Don't transform FormData
      }]
    });
    return response.data;
  }
};

// Attendance API calls
export const attendanceAPI = {
  getAttendance: async (employeeId = null, startDate = null, endDate = null) => {
    const params = new URLSearchParams();
    if (employeeId) params.append('employee_id', employeeId);
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    
    const response = await api.get(`/attendance?${params.toString()}`);
    return response.data;
  },

  markAttendance: async (attendanceData) => {
    const response = await api.post('/attendance', attendanceData);
    return response.data;
  }
};

// Geofence API calls
export const geofenceAPI = {
  getGeofence: async () => {
    const response = await api.get('/geofence');
    return response.data;
  },

  updateGeofence: async (geofenceData) => {
    const response = await api.put('/geofence', geofenceData);
    return response.data;
  }
};

// Health check (existing endpoints)
export const healthAPI = {
  check: async () => {
    const response = await api.get('/health');
    return response.data;
  },

  basic: async () => {
    const response = await api.get('/');
    return response.data;
  }
};

export default api;