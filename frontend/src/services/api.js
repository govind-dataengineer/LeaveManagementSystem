import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

let token = localStorage.getItem('token');

const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

apiClient.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authService = {
  login: (username, password) => apiClient.post('/auth/login', { username, password }),
  logout: () => apiClient.post('/auth/logout'),
  verify: () => apiClient.get('/auth/verify'),
  changePassword: (current, newPass) => apiClient.post('/auth/change-password', { 
    current_password: current, 
    new_password: newPass 
  })
};

export const employeeService = {
  getAll: (params) => apiClient.get('/employees', { params }),
  getById: (id) => apiClient.get(`/employees/${id}`),
  create: (data) => apiClient.post('/employees', data),
  update: (id, data) => apiClient.put(`/employees/${id}`, data),
  delete: (id) => apiClient.delete(`/employees/${id}`),
  import: (employees) => apiClient.post('/employees/import', { employees })
};

export const leaveService = {
  getBalance: (employeeId) => apiClient.get(`/leave/balance/${employeeId}`),
  getApplications: (params) => apiClient.get('/leave/applications', { params }),
  getApplicationById: (id) => apiClient.get(`/leave/applications/${id}`),
  apply: (data) => apiClient.post('/leave/apply', data),
  approve: (id, status, reason) => apiClient.put(`/leave/applications/${id}`, { status, reason }),
  cancel: (id) => apiClient.delete(`/leave/applications/${id}`)
};

export const holidayService = {
  getAll: (params) => apiClient.get('/holidays', { params }),
  create: (data) => apiClient.post('/holidays', data),
  update: (id, data) => apiClient.put(`/holidays/${id}`, data),
  delete: (id) => apiClient.delete(`/holidays/${id}`)
};

export const dashboardService = {
  getStats: () => apiClient.get('/dashboard/stats'),
  getOnLeaveToday: () => apiClient.get('/dashboard/on-leave-today'),
  getRecentApplications: () => apiClient.get('/dashboard/recent-applications'),
  getChartsData: () => apiClient.get('/dashboard/charts-data')
};

export const reportService = {
  getLeaveBalance: (params) => apiClient.get('/reports/leave-balance', { params }),
  getUtilization: (params) => apiClient.get('/reports/leave-utilization', { params }),
  getDepartmentWise: () => apiClient.get('/reports/department-wise'),
  getYearEndSummary: () => apiClient.get('/reports/year-end-summary'),
  export: (data) => apiClient.post('/reports/export', data)
};

export const yearEndService = {
  preview: () => apiClient.post('/year-end/preview'),
  process: () => apiClient.post('/year-end/process'),
  getHistory: () => apiClient.get('/year-end/history')
};

export const settingsService = {
  getAll: () => apiClient.get('/settings'),
  update: (data) => apiClient.put('/settings', data),
  getLeaveTypes: () => apiClient.get('/settings/leave-types'),
  updateLeaveType: (id, data) => apiClient.put(`/settings/leave-types/${id}`, data),
  backup: () => apiClient.post('/settings/backup')
};

export default apiClient;
