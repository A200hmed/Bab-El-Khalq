// Backend URL - set VITE_API_URL to your Railway URL in production
const API_BASE = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace('/api/menu', '')  // support legacy env
  : 'http://localhost:3000';

const ADMIN_SECRET = import.meta.env.VITE_ADMIN_SECRET || 'admin123';

const MENU_URL      = `${API_BASE}/api/menu`;
const CATEGORY_URL  = `${API_BASE}/api/categories`;

// ─── Helpers ─────────────────────────────────────────────────────────────────

const authFetch = async (url: string, options: RequestInit = {}): Promise<Response> => {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${ADMIN_SECRET}`,
      ...options.headers,
    },
  });
  return res;
};

const handleResponse = async (res: Response) => {
  if (!res.ok && res.status !== 204) {
    let msg = `HTTP ${res.status}`;
    try { const j = await res.json(); msg = j.error || msg; } catch {}
    throw new Error(msg);
  }
  if (res.status === 204) return true;
  return res.json();
};

// ─── Auth (kept for compatibility) ───────────────────────────────────────────

export const signUp   = async () => ({ user: { id: '1', email: 'admin@example.com' } });
export const signIn   = async () => ({ user: { id: '1', email: 'admin@example.com' } });
export const signOut  = async () => true;
export const getSession = async () => ({ user: { id: '1', email: 'admin@example.com' } });

// ─── Menu API ─────────────────────────────────────────────────────────────────

export const getProducts = async () => {
  const res = await fetch(MENU_URL);
  return handleResponse(res);
};

export const createProduct = async (product: any) => {
  const res = await authFetch(MENU_URL, {
    method: 'POST',
    body: JSON.stringify(product),
  });
  return handleResponse(res);
};

export const updateProduct = async (id: string, updates: any) => {
  const res = await authFetch(`${MENU_URL}/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  });
  return handleResponse(res);
};

export const deleteProduct = async (id: string) => {
  const res = await authFetch(`${MENU_URL}/${id}`, { method: 'DELETE' });
  return handleResponse(res);
};

// ─── Image Upload (placeholder) ───────────────────────────────────────────────

export const uploadImage = async (file: File) => ({
  url: `https://picsum.photos/seed/${encodeURIComponent(file.name)}/400/300`,
});

// ─── Categories API ───────────────────────────────────────────────────────────

export const getCategories = async () => {
  const res = await fetch(CATEGORY_URL);
  return handleResponse(res);
};

export const createCategory = async (name: string) => {
  const res = await authFetch(CATEGORY_URL, {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
  return handleResponse(res);
};

export const deleteCategory = async (id: number) => {
  const res = await authFetch(`${CATEGORY_URL}/${id}`, { method: 'DELETE' });
  return handleResponse(res);
};
