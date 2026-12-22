import client, { USE_MOCK } from './client.js';
import { mockApi } from './mock.js';

const cleanParams = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));

const realApi = {
  login: (email, password) => client.post('/auth/login', { email, password }).then((r) => r.data),
  register: (data) => client.post('/auth/register', data).then((r) => r.data),
  getProfile: () => client.get('/auth/me').then((r) => r.data),
  updateProfile: (data) => client.put('/auth/profile', data).then((r) => r.data),
  changePassword: (data) => client.put('/auth/password', data).then((r) => r.data),

  getCategories: () => client.get('/categories').then((r) => r.data),
  createCategory: (data) => client.post('/categories', data).then((r) => r.data),
  updateCategory: (id, data) => client.put(`/categories/${id}`, data).then((r) => r.data),
  deleteCategory: (id) => client.delete(`/categories/${id}`),

  getTransactions: (params) => client.get('/transactions', { params: cleanParams(params) }).then((r) => r.data),
  exportTransactionsCsv: (params) =>
    client.get('/transactions/export', { params: cleanParams(params), responseType: 'blob' }).then((r) => r.data),
  createTransaction: (data) => client.post('/transactions', data).then((r) => r.data),
  updateTransaction: (id, data) => client.put(`/transactions/${id}`, data).then((r) => r.data),
  deleteTransaction: (id) => client.delete(`/transactions/${id}`),

  getMonthlyStats: (month) => client.get('/stats/monthly', { params: { month } }).then((r) => r.data),
  getMonthlyTrend: (month, months = 6) =>
    client.get('/stats/trend', { params: { month, months } }).then((r) => r.data),

  getBudgets: (month) => client.get('/budgets', { params: { month } }).then((r) => r.data),
  upsertBudget: (data) => client.put('/budgets', data).then((r) => r.data),
  deleteBudget: (id) => client.delete(`/budgets/${id}`),
  copyPrevBudgets: (month) => client.post('/budgets/copy-prev', { month }).then((r) => r.data),
};

export default USE_MOCK ? mockApi : realApi;
