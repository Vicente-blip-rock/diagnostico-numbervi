const BASE = import.meta.env.VITE_API_URL || '/api';

function getToken() { return localStorage.getItem('nv_token'); }

async function req(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error del servidor');
  return data;
}

export const api = {
  login: (email, password) => req('POST', '/auth/login', { email, password }),
  setup: (email, password, nombre) => req('POST', '/auth/setup', { email, password, nombre }),
  getProyectos: () => req('GET', '/proyectos'),
  createProyecto: (data) => req('POST', '/proyectos', data),
  getProyecto: (id) => req('GET', `/proyectos/${id}`),
  updateProyecto: (id, data) => req('PUT', `/proyectos/${id}`, data),
  deleteProyecto: (id) => req('DELETE', `/proyectos/${id}`),
  saveRespuesta: (proyectoId, preguntaId, data) =>
    req('PUT', `/proyectos/${proyectoId}/respuestas/${preguntaId}`, data),
  saveBulk: (proyectoId, cambios) =>
    req('PUT', `/proyectos/${proyectoId}/respuestas/bulk`, { cambios }),
};
