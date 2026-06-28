/**
 * api.js — Ashgrove Hall API client
 * Handles JWT storage, auto-refresh, and all endpoint calls.
 * Loaded first on every page via <script src="js/api.js">
 */

const api = (() => {
  // ── Config ───────────────────────────────────────────────
  // Change this to your Railway URL before deploying
  const BASE = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? 'http://localhost:3000/api'
    : 'https://ashgrove-hall-api-production.up.railway.app/api';   // ← replace after deploy

  // ── Token storage ────────────────────────────────────────
  const KEYS = { access: 'hm_access', refresh: 'hm_refresh', user: 'hm_user' };

  function getAccess()  { return localStorage.getItem(KEYS.access); }
  function getRefresh() { return localStorage.getItem(KEYS.refresh); }
  function getUser()    { try { return JSON.parse(localStorage.getItem(KEYS.user)); } catch { return null; } }

  function saveTokens({ access_token, refresh_token, user }) {
    localStorage.setItem(KEYS.access,  access_token);
    localStorage.setItem(KEYS.refresh, refresh_token);
    if (user) localStorage.setItem(KEYS.user, JSON.stringify(user));
  }

  function clearTokens() {
    Object.values(KEYS).forEach(k => localStorage.removeItem(k));
  }

  function isLoggedIn() { return !!getAccess(); }

  // ── Core fetch ───────────────────────────────────────────
  let refreshPromise = null;   // deduplicate concurrent refresh attempts

  async function request(path, opts = {}, _retry = false) {
    const headers = {
      'Content-Type': 'application/json',
      ...(opts.headers || {}),
    };
    const token = getAccess();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(BASE + path, {
      ...opts,
      headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });

    // ── 401: try refresh once ────────────────────────────
    if (res.status === 401 && !_retry) {
      const rt = getRefresh();
      if (!rt) { clearTokens(); window.location.href = 'login.html'; return; }

      if (!refreshPromise) {
        refreshPromise = fetch(`${BASE}/auth/refresh`, {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({ refresh_token: rt }),
        }).then(async r => {
          refreshPromise = null;
          if (!r.ok) throw new Error('Refresh failed');
          const data = await r.json();
          saveTokens({ ...data, user: getUser() });
          return data;
        }).catch(() => {
          refreshPromise = null;
          clearTokens();
          window.location.href = 'login.html';
        });
      }

      await refreshPromise;
      return request(path, opts, true);  // retry with new token
    }

    if (res.status === 204) return null;

    const data = await res.json();
    if (!res.ok) {
      const msg = data?.error || data?.errors?.[0]?.msg || `HTTP ${res.status}`;
      throw new Error(msg);
    }
    return data;
  }

  // ── Convenience wrappers ─────────────────────────────────
  const get    = (path)       => request(path);
  const post   = (path, body) => request(path, { method: 'POST',   body });
  const patch  = (path, body) => request(path, { method: 'PATCH',  body });
  const del    = (path)       => request(path, { method: 'DELETE' });

  // ── Auth ─────────────────────────────────────────────────
  async function login(email, password) {
    const data = await post('/auth/login', { email, password });
    saveTokens(data);
    return data;
  }

  async function logout() {
    try { await post('/auth/logout', { refresh_token: getRefresh() }); } catch {}
    clearTokens();
    window.location.href = 'login.html';
  }

  function requireAuth() {
    if (!isLoggedIn()) window.location.href = 'login.html';
  }

  // ── Dashboard ────────────────────────────────────────────
  const getDashboard    = () => get('/dashboard');

  // ── Rooms ────────────────────────────────────────────────
  const getRooms        = (params = '') => get(`/rooms?${params}`);
  const getRoom         = (id)          => get(`/rooms/${id}`);
  const createRoom      = (body)        => post('/rooms', body);
  const updateRoom      = (id, body)    => patch(`/rooms/${id}`, body);
  const deleteRoom      = (id)          => del(`/rooms/${id}`);

  // ── Students ─────────────────────────────────────────────
  const getStudents     = (params = '') => get(`/students?${params}`);
  const getStudent      = (id)          => get(`/students/${id}`);
  const createStudent   = (body)        => post('/students', body);
  const updateStudent   = (id, body)    => patch(`/students/${id}`, body);
  const assignRoom      = (id, body)    => patch(`/students/${id}/assign-room`, body);

  // ── Notices ──────────────────────────────────────────────
  const getNotices      = (params = '') => get(`/notices?${params}`);
  const createNotice    = (body)        => post('/notices', body);
  const updateNotice    = (id, body)    => patch(`/notices/${id}`, body);
  const deleteNotice    = (id)          => del(`/notices/${id}`);

  // ── Complaints ───────────────────────────────────────────
  const getComplaints   = (params = '') => get(`/complaints?${params}`);
  const getComplaint    = (id)          => get(`/complaints/${id}`);
  const createComplaint = (body)        => post('/complaints', body);
  const updateComplaint = (id, body)    => patch(`/complaints/${id}`, body);
  const addComment      = (id, body)    => post(`/complaints/${id}/comments`, body);

  // ── Invoices ─────────────────────────────────────────────
  const getInvoices     = (params = '') => get(`/invoices?${params}`);
  const getInvoice      = (id)          => get(`/invoices/${id}`);
  const createInvoice   = (body)        => post('/invoices', body);
  const recordPayment   = (id, body)    => post(`/invoices/${id}/payments`, body);
  const getFeeSummary   = ()            => get('/invoices/summary');

  // ── Visitors ─────────────────────────────────────────────
  const getVisitors     = (params = '') => get(`/visitors?${params}`);
  const getVisitorStats = ()            => get('/visitors/stats');
  const createVisitor   = (body)        => post('/visitors', body);
  const checkoutVisitor = (id)          => patch(`/visitors/${id}/checkout`, {});

  // ── Me ───────────────────────────────────────────────────
  const getMe = () => get('/auth/me');

  // ── Public API ───────────────────────────────────────────
  return {
    isLoggedIn, getUser, requireAuth, login, logout,
    getDashboard,
    getRooms, getRoom, createRoom, updateRoom, deleteRoom,
    getStudents, getStudent, createStudent, updateStudent, assignRoom,
    getNotices, createNotice, updateNotice, deleteNotice,
    getComplaints, getComplaint, createComplaint, updateComplaint, addComment,
    getInvoices, getInvoice, createInvoice, recordPayment, getFeeSummary,
    getVisitors, getVisitorStats, createVisitor, checkoutVisitor,
    getMe,
  };
})();
