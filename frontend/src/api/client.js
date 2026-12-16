import axios from 'axios';

const AUTH_TOKEN_KEY = 'financedesk_auth_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

let unauthorizedHandler = null;

export const getAuthToken = () => localStorage.getItem(AUTH_TOKEN_KEY);

export const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  }
};

export const clearAuthToken = () => {
  localStorage.removeItem(AUTH_TOKEN_KEY);
};

export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || '';
    if (error.response?.status === 401 && !requestUrl.includes('/auth/login')) {
      clearAuthToken();
      if (unauthorizedHandler) {
        unauthorizedHandler();
      }
    }
    return Promise.reject(error);
  }
);

export const login = async (username, password) => {
  const { data } = await api.post('/auth/login', { username, password });
  return data;
};

export const getMe = async () => {
  const { data } = await api.get('/auth/me');
  return data;
};

export const getInvoices = async () => {
  const { data } = await api.get('/invoices');
  return data;
};

export const activateTax = async (payload) => {
  const { data } = await api.post('/invoices/tax/activate', payload);
  return data;
};

export const editTax = async (typeId, invoiceId, payload) => {
  const { data } = await api.put(`/invoices/${typeId}/${invoiceId}/tax`, payload);
  return data;
};

export const toggleDispute = async (typeId, invoiceId, payload) => {
  const { data } = await api.post(`/invoices/${typeId}/${invoiceId}/dispute-toggle`, payload);
  return data;
};

export const getPayments = async () => {
  const { data } = await api.get('/payments');
  return data;
};

export const createPayment = async (payload) => {
  const { data } = await api.post('/payments', payload);
  return data;
};

export const getCompanies = async () => {
  const { data } = await api.get('/companies');
  return data;
};

export const getCompany = async (id) => {
  const { data } = await api.get(`/companies/${id}`);
  return data;
};

export const getActivityLogs = async (params = {}) => {
  const { data } = await api.get('/activity-logs', { params });
  return data;
};

export const createActivityLog = async (payload) => {
  const { data } = await api.post('/activity-logs', payload);
  return data;
};

export default api;
