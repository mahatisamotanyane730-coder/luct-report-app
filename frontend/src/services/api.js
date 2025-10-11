import axios from 'axios';

const api = axios.create({
  baseURL: 'https://luct-report-app-backend-1.onrender.com/api', // ✅ UPDATED
  headers: { 
    'Content-Type': 'application/json',
  },
  timeout: 10000
});

// FIXED: Request interceptor with proper token handling
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers['x-auth-token'] = token; // ✅ FIXED: Use correct header name
  }
  console.log('🔄 API Request:', config.method?.toUpperCase(), config.url, 'with token:', !!token);
  return config;
}, error => {
  return Promise.reject(error);
});

// FIXED: Response interceptor with better error handling
api.interceptors.response.use(
  response => {
    console.log('✅ API Response:', response.status, response.config.url);
    return response;
  },
  error => {
    console.error('❌ API Error:', {
      url: error.config?.url,
      status: error.response?.status,
      message: error.response?.data?.msg || error.message,
      data: error.response?.data
    });
    
    // Handle specific error cases
    if (error.response?.status === 401) {
      console.error('🛑 Authentication failed - redirect to login');
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    
    return Promise.reject(error);
  }
);

// Export API calls (NO CHANGES NEEDED HERE - your existing exports are fine)
export const monitoringAPI = {
  getData: (userId) => api.get(`/reports/monitoring/${userId}`),
  reviewReport: (reportId, data) => api.post(`/reports/review/${reportId}`, data),
};
export const ratingsAPI = {
  submitRating: (data) => api.post('/ratings/submit', data),
  getRatees: () => api.get('/ratings/ratees'),
  getReceivedRatings: () => api.get('/ratings/received'),
  getRatings: () => api.get('/ratings/view')
};
export const usersAPI = {
  getRecipients: () => api.get('/users/recipients'),
};

export const feedbackAPI = {
  submitFeedback: (data) => api.post('/feedback/submit', data),
  getFeedback: (reportId) => api.get(`/feedback/report/${reportId}`),
};

export const reportsAPI = {
  submitReport: (data) => api.post('/reports/submit', data),
  viewReports: () => api.get('/reports/view'),
  searchReports: (query) => api.get(`/reports/search?q=${query}`),
  exportExcel: () => api.get('/reports/export/excel', { responseType: 'blob' }),
};

export default api;
