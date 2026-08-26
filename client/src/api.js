// API helper module with JWT injection

const API_BASE = '/api';

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('family_savings_token');
  
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.error || 'An error occurred during request.');
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const authApi = {
  login: (username, password) => apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password })
  }),
  getMe: () => apiRequest('/auth/me'),
  getDemoUsers: () => apiRequest('/auth/demo-users'),
  changePassword: (currentPassword, newPassword) => apiRequest('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword })
  })
};

export const membersApi = {
  getAll: () => apiRequest('/members'),
  getById: (id) => apiRequest(`/members/${id}`),
  create: (memberData) => apiRequest('/members', {
    method: 'POST',
    body: JSON.stringify(memberData)
  }),
  update: (id, memberData) => apiRequest(`/members/${id}`, {
    method: 'PUT',
    body: JSON.stringify(memberData)
  }),
  delete: (id) => apiRequest(`/members/${id}`, {
    method: 'DELETE'
  })
};

export const transactionsApi = {
  getAll: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        query.append(key, val);
      }
    });
    const qs = query.toString();
    return apiRequest(`/transactions${qs ? `?${qs}` : ''}`);
  },
  getById: (id) => apiRequest(`/transactions/${id}`),
  create: (txData) => apiRequest('/transactions', {
    method: 'POST',
    body: JSON.stringify(txData)
  }),
  update: (id, txData) => apiRequest(`/transactions/${id}`, {
    method: 'PUT',
    body: JSON.stringify(txData)
  }),
  delete: (id) => apiRequest(`/transactions/${id}`, {
    method: 'DELETE'
  })
};

export const statsApi = {
  getGroupSummary: () => apiRequest('/stats/group-summary'),
  getMonthlyTrends: () => apiRequest('/stats/monthly-trends'),
  getMySummary: () => apiRequest('/stats/my-summary')
};

export const notesApi = {
  getAll: () => apiRequest('/notes'),
  getCurrent: () => apiRequest('/notes/current'),
  getByMonth: (monthYear) => apiRequest(`/notes/${monthYear}`),
  save: (noteData) => apiRequest('/notes', {
    method: 'POST',
    body: JSON.stringify(noteData)
  }),
  delete: (id) => apiRequest(`/notes/${id}`, { method: 'DELETE' })
};

