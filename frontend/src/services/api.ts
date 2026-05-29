import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cf_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('cf_user');
      localStorage.removeItem('cf_token');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (data: any) => api.post('/auth/login', data),
  register: (data: any) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
};

export const resourceApi = {
  getAll: () => api.get('/resources'),
  getAvailable: (params: any) => api.get('/resources/available', { params }),
};

export const bookingApi = {
  create: (data: any) => api.post('/bookings', data),
  createRecurring: (data: any) => api.post('/bookings/recurring', data),
  getMy: () => api.get('/bookings/my'),
  cancel: (id: number, cancelAll?: boolean) => api.put(`/bookings/${id}/cancel${cancelAll ? '?cancel_all=true' : ''}`),
};

export const equipmentApi = {
  getAll: () => api.get('/equipment'),
};

export const lendingApi = {
  create: (data: any) => api.post('/lending', data),
  getMy: () => api.get('/lending/my'),
  cancel: (id: number) => api.put(`/lending/${id}/cancel`),
  return: (id: number) => api.put(`/lending/${id}/return`),
};

export const adminApi = {
  getPendingBookings: () => api.get('/admin/pending-bookings'),
  approveBooking: (id: number, comments?: string) => api.put(`/admin/bookings/${id}/approve`, { comments }),
  rejectBooking: (id: number, reason: string) => api.put(`/admin/bookings/${id}/reject`, { reason, comments: reason }),
  
  getPendingLendings: () => api.get('/admin/pending-lending'),
  approveLending: (id: number, comments?: string) => api.put(`/admin/lending/${id}/approve`, { comments }),
  rejectLending: (id: number, reason: string) => api.put(`/admin/lending/${id}/reject`, { reason, comments: reason }),

  addResource: (data: any) => api.post('/admin/resources', data),
  addEquipment: (data: any) => api.post('/admin/equipment', data),

  updateResourceStatus: (id: number, status: string) => api.patch(`/admin/resources/${id}/status`, { status }),
  updateEquipmentStatus: (id: number, status: string) => api.patch(`/admin/equipment/${id}/status`, { status }),
  
  getAutoApproved: () => api.get('/admin/auto-approved'),
  getAutoApprovedBookings: () => api.get('/admin/auto-approved/bookings'),
  getAutoApprovedLendings: () => api.get('/admin/auto-approved/lendings'),
  getAnalytics: () => api.get('/admin/analytics/stats'),

  // Global stats & timeline
  getGlobalStats: () => api.get('/admin/global-stats'),
  getRecentTimeline: (limit?: number) => api.get('/admin/recent-timeline', { params: { limit } }),

  // Low-rated resources
  getLowRatedResources: () => api.get('/admin/low-rated-resources'),

  // Audit log & undo/redo
  getAuditLogs: (params?: any) => api.get('/admin/audit-logs', { params }),
  undoAction: (auditId: number) => api.post('/admin/undo', { audit_id: auditId }),
  redoAction: (auditId: number) => api.post('/admin/redo', { audit_id: auditId }),
};

export const penaltyApi = {
  getMy: () => api.get('/penalties/my'),
  check: () => api.get('/penalties/check'),
  getAll: () => api.get('/penalties/all'),
  waive: (id: number) => api.put(`/penalties/${id}/waive`),
};

export const suggestionApi = {
  getSuggestions: (params: any) => api.get('/suggestions', { params }),
};

export const ratingApi = {
  submit: (data: any) => api.post('/ratings', data),
  get: (type: string, id: number) => api.get(`/ratings/${type}/${id}`),
  getUser: () => api.get('/ratings/user'),
  delete: (id: number) => api.delete(`/ratings/${id}`),
};

export const notificationApi = {
  getPreferences: () => api.get('/notifications/preferences'),
  updatePreferences: (data: any) => api.put('/notifications/preferences', data),
  getLogs: (params?: any) => api.get('/notifications/logs', { params }),
};

export const waitlistApi = {
  getMy: () => api.get('/waitlist/my'),
  leave: (id: number) => api.delete(`/waitlist/${id}`),
};

export const qrApi = {
  getBookingQR: (id: number) => api.get(`/qr/bookings/${id}/qr`, { responseType: 'blob' }),
  getLendingQR: (id: number) => api.get(`/qr/lending/${id}/qr`, { responseType: 'blob' }),
  checkin: (token: string) => api.post('/qr/checkin', { token }),
  checkout: (token: string) => api.post('/qr/checkout', { token }),
};

export default api;
