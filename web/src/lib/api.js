/**
 * Thin API client. Every request goes to the Express API (same origin in dev
 * through the Vite proxy) and carries the stored bearer token.
 */

const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const TOKEN_KEY = 'plc.token';
const USER_KEY = 'plc.user';

export class ApiError extends Error {
  constructor(message, { status, code, payload } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.payload = payload;
  }
}

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY) || '',
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
  user: {
    get() {
      try {
        return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
      } catch {
        return null;
      }
    },
    set: (user) => localStorage.setItem(USER_KEY, JSON.stringify(user)),
  },
};

async function request(path, { method = 'GET', body, formData, signal } = {}) {
  const headers = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: formData ?? (body !== undefined ? JSON.stringify(body) : undefined),
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('Cannot reach the server. Is the API running?', { code: 'NETWORK' });
  }

  const isJson = (response.headers.get('content-type') ?? '').includes('application/json');
  const payload = isJson ? await response.json().catch(() => ({})) : {};

  if (!response.ok) {
    throw new ApiError(payload.error || 'Something went wrong. Please try again.', {
      status: response.status,
      code: payload.code,
      payload,
    });
  }

  return payload.data;
}

/** Authenticated binary fetch, used for opening and downloading files. */
async function blob(path) {
  const token = tokenStore.get();
  const response = await fetch(`${BASE}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new ApiError(payload.error || 'That file could not be opened.', { status: response.status });
  }
  return response.blob();
}

/** Multipart POST with progress — fetch() cannot report upload progress. */
function uploadWithProgress(path, formData, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${BASE}${path}`);
    const token = tokenStore.get();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      let payload = {};
      try {
        payload = JSON.parse(xhr.responseText || '{}');
      } catch {
        payload = {};
      }
      if (xhr.status >= 200 && xhr.status < 300) return resolve(payload.data);
      return reject(new ApiError(payload.error || 'That file could not be uploaded.', { status: xhr.status }));
    };
    xhr.onerror = () => reject(new ApiError('The upload failed. Check your connection.', {}));
    xhr.send(formData);
  });
}

export const api = {
  health: () => request('/api/health'),

  auth: {
    register: (body) => request('/api/auth/register', { method: 'POST', body }),
    verify: (body) => request('/api/auth/verify', { method: 'POST', body }),
    resend: (body) => request('/api/auth/resend', { method: 'POST', body }),
    login: (body) => request('/api/auth/login', { method: 'POST', body }),
    me: () => request('/api/auth/me'),
  },

  documents: {
    list: (params = {}) => {
      const query = new URLSearchParams(
        Object.entries(params).filter(([, value]) => value !== '' && value != null),
      ).toString();
      return request(`/api/documents${query ? `?${query}` : ''}`);
    },
    upload: (formData, onProgress) => uploadWithProgress('/api/documents', formData, onProgress),
    update: (id, body) => request(`/api/documents/${id}`, { method: 'PATCH', body }),
    remove: (id) => request(`/api/documents/${id}`, { method: 'DELETE' }),
    blob,
  },

  schedule: {
    list: (params = {}) => {
      const query = new URLSearchParams(
        Object.entries(params).filter(([, value]) => value !== '' && value != null),
      ).toString();
      return request(`/api/schedule${query ? `?${query}` : ''}`);
    },
    create: (body) => request('/api/schedule', { method: 'POST', body }),
    update: (id, body) => request(`/api/schedule/${id}`, { method: 'PATCH', body }),
    remove: (id) => request(`/api/schedule/${id}`, { method: 'DELETE' }),
  },

  certifications: {
    list: (params = {}) => {
      const query = new URLSearchParams(
        Object.entries(params).filter(([, value]) => value !== '' && value != null),
      ).toString();
      return request(`/api/certifications${query ? `?${query}` : ''}`);
    },
    create: (formData, onProgress) => uploadWithProgress('/api/certifications', formData, onProgress),
    update: (id, body) => request(`/api/certifications/${id}`, { method: 'PATCH', body }),
    remove: (id) => request(`/api/certifications/${id}`, { method: 'DELETE' }),
    blob,
  },

  dashboard: () => request('/api/dashboard'),
};
