/**
 * API Client
 * Connects frontend to backend REST API
 */

import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

// Create axios instance
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Unauthorized - clear token and redirect to login
      localStorage.removeItem('auth_token');
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ==================== PROBLEMS ====================

export const getProblems = async (params?: {
  page?: number;
  limit?: number;
  difficulty?: string;
  tags?: string;
  search?: string;
  company?: string;
}) => {
  const response = await apiClient.get('/problems', { params });
  return response.data;
};

export const getProblem = async (id: string) => {
  const response = await apiClient.get(`/problems/${id}`);
  return response.data;
};

export const getProblemStats = async (id: string) => {
  const response = await apiClient.get(`/problems/${id}/stats`);
  return response.data;
};

// ==================== SUBMISSIONS ====================

export const submitCode = async (data: {
  problemId: string;
  code: string;
  language: string;
}) => {
  const response = await apiClient.post('/submissions', data);
  return response.data;
};

export const runCode = async (data: {
  problemId: string;
  code: string;
  language: string;
}) => {
  const response = await apiClient.post('/submissions/run', data);
  return response.data;
};

export const testCode = async (data: {
  problemId: string;
  code: string;
  language: string;
}) => {
  const response = await apiClient.post('/submissions/test', data);
  return response.data;
};

export const getSubmission = async (id: string) => {
  const response = await apiClient.get(`/submissions/${id}`);
  return response.data;
};

export const getUserSubmissions = async (
  userId: string,
  params?: {
    page?: number;
    limit?: number;
    problemId?: string;
    verdict?: string;
  }
) => {
  const response = await apiClient.get(`/submissions/user/${userId}`, { params });
  return response.data;
};

// ==================== USERS ====================

export const register = async (data: {
  username: string;
  email: string;
  password: string;
}) => {
  const response = await apiClient.post('/users/register', data);
  return response.data;
};

export const login = async (data: { email: string; password: string }) => {
  const response = await apiClient.post('/users/login', data);
  return response.data;
};

export const getUserStats = async (userId: string) => {
  const response = await apiClient.get(`/users/${userId}/stats`);
  return response.data;
};

export const getCurrentUser = async () => {
  const response = await apiClient.get('/users/me');
  return response.data;
};

export default apiClient;
