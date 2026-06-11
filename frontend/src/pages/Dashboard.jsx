import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { api } from '../api';
import { SEMAFORO, SEM_COLOR } from '../data/preguntas';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [proyectos, setProyectos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ nombre: '', empresa: '', obra: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadProyectos(); }, []);

  async function loadProyectos() {
    try { setProyectos(await api.getProyectos()); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function createProyecto(e) {
    e.preventDefault(); setSaving(true);
    try {
      const p = await api.createProyecto(form);
      navigate(`/diagnostico/${p.id}`);
    } catch (err) { alert(err.message); }
    finally { setSaving(false); }
  }

  async function deleteProyecto(id, nombre) {
    if (!confirm(`¿Eliminar el proyecto "${nombre}"? Esta acción no se puede deshacer.`)) return;
    await api.deleteProyecto(id);
    loadProyectos();
  }

  const semColor = (avg) => avg > 0 ? SEM_COLOR(avg) : '#94a3b8';
  const semLabel = (avg) => avg > 0 ? SEMAFORO(avg) : 'Sin datos';

  return (
    <div style={{ maxWidth: 860, margin: '0 auto', padding: '1.5rem 1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div>
          <div style={{ fontSize: 22, fontWeight: 600, color: '#1e3a5f' }}>
            NUMBER<span style={{ color: '#2563eb' }}>VI</span>
          </div>
          <div style={{ fontSize: 13, color: '#64748b' }}>Hola, {user?.nombre} — Diagnósticos de Madurez</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn primary" onClick={() => setShowNew(true)}>
            <i className="ti ti-plus" aria-hidden="true" /> Nuevo diagnóstico
          </button>
          <button className="btn" onClick={logout}>
            <i className="ti ti-logout" aria-hidden="true" /> Salir
          </button>
        </div>
      </div>

      {showNew && (
        <div className="card" style={{ marginBottom: '1.5rem', borderColor: '#2563eb' }}>
          <div style={{ fontWeight: 500, marginBottom: 12, fontSize: 15 }}>Nuevo diagnóstico</div>
          <form onSubmit={createProyecto}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label>Nombre del diagnóstico *</label>
                <input type="text" required placeholder="Ej: PMT — Hospital Constitución" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Empresa / Cliente *</label>
                <input type="text" required placeholder="Nombre de la constructora" value={form.empresa} onChange={e => setForm({ ...form, empresa: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label>Nombre de la obra</label>
              <input type="text" placeholder="Ej: Obras IMIV Hospital Constitución" value={form.obra} onChange={e => setForm({ ...form, obra: e.target.value })} />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="btn primary" disabled={saving}>
                {saving ? <span className="spinner" /> : 'Iniciar diagnóstico →'}
              </button>
              <button type="button" className="btn" onClick={() => setShowNew(false)}>Cancelar</button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}><span className="spinner" style={{ margin: '0 auto' }} /></div>
      ) : proyectos.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: '#94a3b8' }}>
          <i className="ti ti-clipboard-list" style={{ fontSize: 48, display: 'block', marginBottom: 12 }} aria-hidden="true" />
          No hay diagnósticos aún. Crea el primero.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {proyectos.map(p => (
            <div key={p.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: 16, cursor: 'pointer' }}
              onClick={() => navigate(`/diagnostico/${p.id}`)}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 500, fontSize: 15 }}>{p.nombre}</div>
                <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>{p.empresa}{p.obra ? ` — ${p.obra}` : ''}</div>
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
                  {new Date(p.created_at).toLocaleDateString('es-CL')} · {p.respondidas || 0} preguntas respondidas
                </div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontSize: 22, fontWeight: 600, color: semColor(parseFloat(p.avg_nota)) }}>
                  {p.avg_nota ? parseFloat(p.avg_nota).toFixed(2) : '—'}
                </div>
                <div style={{ fontSize: 11, color: semColor(parseFloat(p.avg_nota)), fontWeight: 500 }}>
                  {semLabel(parseFloat(p.avg_nota))}
                </div>
              </div>
              <button className="btn danger sm" onClick={e => { e.stopPropagation(); deleteProyecto(p.id, p.nombre); }}>
                <i className="ti ti-trash" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
