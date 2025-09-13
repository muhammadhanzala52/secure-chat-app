import axios from 'axios';

const API_BASE_URL = 'http://localhost:4000/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 second timeout
});

// Add request interceptor for logging
api.interceptors.request.use(
  (config) => {
    console.log('API Request:', config.method?.toUpperCase(), config.url);
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    console.log('API Response:', response.status, response.config.url);
    return response;
  },
  (error) => {
    console.error('API Response Error:', error.response?.status, error.response?.data);
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (userData: any) => api.post('/auth/register', userData),
  login: (credentials: any) => api.post('/auth/login', credentials),
  getPreKeys: (userId: string) => api.get(`/auth/prekeys/${userId}`),
  getUsers: () => api.get('/auth/users'),
  testDB: () => api.get('/auth/test-db'), // Add this for testing
};

// Messages API
export const messagesAPI = {
  send: (messageData: any) => api.post('/messages/send', messageData),
  getMessages: (userId: string, contactId: string) => 
    api.get(`/messages/${userId}?contactId=${contactId}`),
};

// Attachments API
export const attachmentsAPI = {
  upload: (formData: FormData) => 
    api.post('/attachments/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  download: (attachmentId: string) => 
    api.get(`/attachments/${attachmentId}`, { responseType: 'blob' }),
};