import axios from 'axios';
export const tokenKey = 'incidentops.session';
export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 12000 });
api.interceptors.request.use(config => {
  const token = sessionStorage.getItem(tokenKey);
  if (token) config.headers.Authorization = 'Bearer ' + token;
  return config;
});
api.interceptors.response.use(response => response.data.data, error => {
  if (error.response?.status === 401 && error.config?.headers?.Authorization === 'Bearer ' + sessionStorage.getItem(tokenKey)) {
    sessionStorage.removeItem(tokenKey);
    window.dispatchEvent(new Event('incidentops:expired'));
  }
  const data = error.response?.data;
  return Promise.reject(new Error(data?.errors?.map(item => item.message).join('. ') || data?.message || 'Unable to reach the API. Try again.'));
});
