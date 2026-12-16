import { supabase } from './supabaseClient';

const API_BASE = import.meta.env.VITE_API_URL || 'https://time-on-duty-backend.onrender.com/api';

async function getAuthHeaders() {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function apiRequest(path, options = {}) {
  const authHeaders = await getAuthHeaders();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...(options.headers || {}),
    },
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(json.error || `Request failed with status ${res.status}`);
    err.status = res.status;
    err.details = json.details || null;
    throw err;
  }
  return json;
}
