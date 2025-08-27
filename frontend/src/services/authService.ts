import axios from 'axios';
import { User } from '../types/auth';

const API_BASE_URL = 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authService = {
  async login(email: string, password: string): Promise<{ user: User; token: string }> {
    try {
      const response = await api.post('/auth/login', { email, password });
      return {
        user: response.data.user,
        token: response.data.token
      };
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.error || 'Login failed');
      }
      throw new Error('Network error. Please check your connection.');
    }
  },

  async register(email: string, password: string, name: string, shopName?: string): Promise<{ user: User; token: string }> {
    try {
      const response = await api.post('/auth/register', { email, password, name, shopName });
      return {
        user: response.data.user,
        token: response.data.token
      };
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.error || 'Registration failed');
      }
      throw new Error('Network error. Please check your connection.');
    }
  },

  async getCurrentUser(): Promise<User> {
    try {
      const response = await api.get('/auth/me');
      return response.data.user;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.error || 'Failed to get user data');
      }
      throw new Error('Network error. Please check your connection.');
    }
  },

  async updateProfile(updates: Partial<User>): Promise<User> {
    try {
      const response = await api.put('/auth/profile', updates);
      return response.data.user;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.error || 'Failed to update profile');
      }
      throw new Error('Network error. Please check your connection.');
    }
  },

  async logout(): Promise<void> {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      // Logout can fail silently
      console.warn('Logout request failed, but continuing with local logout');
    }
  },
};