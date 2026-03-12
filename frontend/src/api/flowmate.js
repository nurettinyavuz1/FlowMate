/**
 * FlowMate API Service
 * Profesyonel API client - Safari/mobil uyumlu dinamik API URL
 */

import { getApiBase } from '../config/api.js';

const getBase = () => (typeof window !== 'undefined' ? getApiBase() : 'http://localhost:4000');

/**
 * Token yönetimi
 */
const getToken = () => localStorage.getItem('flowmate-token');

const authHeaders = () => {
  const token = getToken();
  return token ? { 'Authorization': `Bearer ${token}` } : {};
};

/**
 * Fetch wrapper with error handling
 */
async function apiRequest(endpoint, options = {}) {
  const url = `${getBase()}${endpoint}`;

  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
      ...options.headers
    },
    ...options
  };

  try {
    const response = await fetch(url, config);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.error || data.message || 'Bir hata oluştu');
    }

    return data;
  } catch (error) {
    console.error(`API Error [${endpoint}]:`, error);
    throw error;
  }
}

// ==========================================
// AUTH API
// ==========================================

export const authAPI = {
  login: (email, password) =>
    apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),

  register: (email, password, name) =>
    apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name })
    }),

  getMe: () => apiRequest('/api/auth/me')
};

// ==========================================
// PLAN API
// ==========================================

export const planAPI = {
  generatePlan: (energy, mood, context) =>
    apiRequest('/api/ai-plan', {
      method: 'POST',
      body: JSON.stringify({ energy, mood, ...context })
    }),

  // Fallback for old endpoint
  generatePlanLegacy: (energy, mood, context) =>
    apiRequest('/ai-plan', {
      method: 'POST',
      body: JSON.stringify({ energy, mood, ...context })
    })
};

// ==========================================
// CHAT API
// ==========================================

export const chatAPI = {
  sendMessage: (message, ml_context) =>
    apiRequest('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message, ml_context })
    }),

  // Legacy
  sendMessageLegacy: (message) =>
    apiRequest('/chatbot', {
      method: 'POST',
      body: JSON.stringify({ message })
    })
};

// ==========================================
// STATS API
// ==========================================

export const statsAPI = {
  getWeekly: () => apiRequest('/api/stats/weekly'),
  getMonthly: () => apiRequest('/api/stats/monthly'),
  getHistory: (page = 1, limit = 10) =>
    apiRequest(`/api/stats/history?page=${page}&limit=${limit}`),
  getUserStats: () => apiRequest('/api/stats/user')
};

// ==========================================
// HEALTH API
// ==========================================

export const healthAPI = {
  check: () => apiRequest('/api/health'),
  getModelInfo: () => apiRequest('/api/model-info')
};

// ==========================================
// LEGACY EXPORTS (uyumluluk için)
// ==========================================

export const getPlan = async (energy, mood, context = {}) => {
  try {
    // Önce legacy endpoint'i dene (authentication gerektirmez)
    return await planAPI.generatePlanLegacy(energy, mood, context);
  } catch {
    // Fallback to new endpoint
    return await planAPI.generatePlan(energy, mood, context);
  }
};

export default {
  auth: authAPI,
  plan: planAPI,
  chat: chatAPI,
  stats: statsAPI,
  health: healthAPI,
  getPlan
};

/**
 * Helper APIs for Chatbot component
 */
export async function analyzeSentiment(text) {
  try {
    return await apiRequest('/api/sentiment', {
      method: 'POST',
      body: JSON.stringify({ text })
    });
  } catch {
    return await apiRequest('/sentiment', {
      method: 'POST',
      body: JSON.stringify({ text })
    });
  }
}

export async function sendChatMessage(message, ml_context, plan_context) {
  try {
    // Önce legacy endpoint'i dene (authentication gerektirmez)
    const res = await chatAPI.sendMessageLegacy(message);
    return res;
  } catch {
    // Fallback to new endpoint
    const res = await chatAPI.sendMessage(message, ml_context);
    return res;
  }
}
