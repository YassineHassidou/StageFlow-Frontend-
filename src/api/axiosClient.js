import axios from 'axios';

export const LOGIN_NOTICE_KEY = 'stageflow_login_notice';
const SESSION_EXPIRED_MESSAGE = 'Session expirée, veuillez vous reconnecter.';
let redirectInProgress = false;

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080',
});

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('stageflow_token');
  if (token && !config.url?.startsWith('/api/auth/')) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

function backendMessage(error) {
  const data = error?.response?.data;
  return typeof data?.message === 'string' ? data.message
    : typeof data?.detail === 'string' ? data.detail : '';
}

function messageIndicatesBlockedAccount(message) {
  return /(bloqu|désactiv|desactiv|suspend|inactif|non[\s_-]*actif|locked|disabled)/i.test(message || '');
}

function redirectToLogin(message) {
  if (redirectInProgress) return;
  redirectInProgress = true;
  try {
    localStorage.removeItem('stageflow_session');
    localStorage.removeItem('stageflow_token');
  } catch { /* Le stockage peut être indisponible dans certains navigateurs. */ }
  try { sessionStorage.setItem(LOGIN_NOTICE_KEY, message); } catch { /* La redirection reste possible sans stockage de session. */ }
  if (window.location.pathname !== '/login') window.location.replace('/login');
}

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = String(error?.config?.url || '');
    const isLoginRequest = /\/api\/auth\/login(?:[?#]|$)/.test(requestUrl);
    const isProtectedRequest = requestUrl.includes('/api/') && !requestUrl.includes('/api/auth/');
    const message = backendMessage(error);
    // Une réponse tardive d’une ancienne session ne doit pas déconnecter la nouvelle.
    const token = localStorage.getItem('stageflow_token');
    if (token && error.config?.headers?.Authorization !== `Bearer ${token}`) return Promise.reject(error);

    if (!isLoginRequest && isProtectedRequest && status === 401) {
      redirectToLogin(messageIndicatesBlockedAccount(message) ? message : SESSION_EXPIRED_MESSAGE);
    } else if (!isLoginRequest && isProtectedRequest && status === 403 && messageIndicatesBlockedAccount(message)) {
      redirectToLogin(message);
    }

    return Promise.reject(error);
  },
);

export default axiosClient;
