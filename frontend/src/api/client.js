import axios from 'axios';

const TOKEN_KEY = 'finance.token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => (token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY));

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  headers: { 'Content-Type': 'application/json' },
});

client.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Unwrap the axios envelope so queries resolve to the response payload directly.
client.interceptors.response.use(
  (res) => res.data,
  (error) => {
    if (error?.response?.status === 401) setToken(null);
    return Promise.reject(error);
  }
);

export const api = {
  auth: {
    login: (username, password) => client.post('/auth/login', { username, password }),
    me: () => client.get('/auth/me'),
  },
  health: () => client.get('/health'),
  accounts: {
    list: (p) => client.get('/accounts', { params: p }),
    create: (d) => client.post('/accounts', d),
    update: (id, d) => client.patch(`/accounts/${id}`, d),
    remove: (id) => client.delete(`/accounts/${id}`),
  },
  journals: {
    list: (p) => client.get('/journal-entries', { params: p }),
    get: (id) => client.get(`/journal-entries/${id}`),
    create: (d) => client.post('/journal-entries', d),
    post: (id) => client.post(`/journal-entries/${id}/post`),
  },
  expenses: {
    list: (p) => client.get('/expenses', { params: p }),
    create: (d) => client.post('/expenses', d),
  },
  payments: {
    list: (p) => client.get('/payments', { params: p }),
    create: (d) => client.post('/payments', d),
    reverse: (id) => client.post(`/payments/${id}/reverse`),
  },
  reports: {
    trialBalance: (p) => client.get('/reports/trial-balance', { params: p }),
    incomeStatement: (p) => client.get('/reports/income-statement', { params: p }),
    balanceSheet: (p) => client.get('/reports/balance-sheet', { params: p }),
    accountBalances: (p) => client.get('/reports/account-balances', { params: p }),
    accountLedger: (id, p) => client.get(`/reports/account-ledger/${id}`, { params: p }),
  },
  audit: { list: (p) => client.get('/audit', { params: p }) },
};
export default client;
