// Helper sisi client untuk memanggil API.
export async function api(path, { method = 'GET', body, formData } = {}) {
  const headers = {};
  if (body && !formData) headers['Content-Type'] = 'application/json';
  const res = await fetch(path, {
    method,
    headers,
    body: formData ?? (body ? JSON.stringify(body) : undefined),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* bukan json */
  }
  if (!res.ok) {
    // Sesi habis -> kembali ke halaman login (kecuali saat login itu sendiri)
    if (res.status === 401 && !path.startsWith('/api/auth/login') && !path.startsWith('/api/auth/me')) {
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    const err = new Error(data?.error || 'Terjadi kesalahan pada server.');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
