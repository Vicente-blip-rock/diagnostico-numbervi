import { useState } from 'react';
import { useAuth } from '../AuthContext';
import { api } from '../api';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [setupMode, setSetupMode] = useState(false);
  const [nombre, setNombre] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      if (setupMode) {
        await api.setup(email, password, nombre);
        const data = await api.login(email, password);
        login(data.token, data.nombre, data.email);
      } else {
        const data = await api.login(email, password);
        login(data.token, data.nombre, data.email);
      }
    } catch (err) {
      setError(err.message);
    } finally { setLoading(false); }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ fontSize: 28, fontWeight: 600, color: '#1e3a5f' }}>
            NUMBER<span style={{ color: '#2563eb' }}>VI</span>
          </div>
          <div style={{ color: '#64748b', marginTop: 4, fontSize: 14 }}>
            {setupMode ? 'Configurar cuenta inicial' : 'Diagnóstico de Madurez v2.0'}
          </div>
        </div>

        <div className="card">
          <form onSubmit={handleSubmit}>
            {setupMode && (
              <div className="form-group">
                <label>Nombre del consultor</label>
                <input type="text" value={nombre} onChange={e => setNombre(e.target.value)} placeholder="Tu nombre" />
              </div>
            )}
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="tu@email.com" />
            </div>
            <div className="form-group">
              <label>Contraseña</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••" />
            </div>
            {error && <p style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{error}</p>}
            <button type="submit" className="btn primary" style={{ width: '100%', justifyContent: 'center', padding: 10 }} disabled={loading}>
              {loading ? <span className="spinner" /> : setupMode ? 'Crear cuenta' : 'Iniciar sesión'}
            </button>
          </form>
          <button onClick={() => { setSetupMode(!setupMode); setError(''); }}
            style={{ marginTop: 12, width: '100%', textAlign: 'center', fontSize: 13, color: '#2563eb', background: 'none', border: 'none', cursor: 'pointer' }}>
            {setupMode ? '← Volver al login' : 'Primera vez — crear cuenta'}
          </button>
        </div>
      </div>
    </div>
  );
}
