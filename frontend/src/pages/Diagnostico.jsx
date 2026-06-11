import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { PREGUNTAS, DIMS_ORDER, DIM_META, ANCLA_LABELS, HALLAZGOS, SEMAFORO, SEM_COLOR, calcScores } from '../data/preguntas';

const TIPO_BADGE = { ENT: 'badge-ent', OBS: 'badge-obs', DOC: 'badge-doc', CTX: 'badge-ctx' };
const TIPO_LABEL = { ENT: 'ENT — Entrevista', OBS: 'OBS — Observación', DOC: 'DOC — Documental', CTX: 'CTX — Contexto' };
const NOTA_COLORS = { 1: '#dc2626', 2: '#ea580c', 3: '#ca8a04', 4: '#16a34a' };
const NOTA_BG = { 1: '#fef2f2', 2: '#fff7ed', 3: '#fefce8', 4: '#f0fdf4' };

function useDebounce(fn, delay) {
  const timer = useRef(null);
  return useCallback((...args) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => fn(...args), delay);
  }, [fn, delay]);
}

export default function Diagnostico() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [proyecto, setProyecto] = useState(null);
  const [notas, setNotas] = useState({});
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [currentDim, setCurrentDim] = useState('CTX');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [view, setView] = useState('guided'); // guided | list | score
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => { loadData(); }, [id]);

  async function loadData() {
    try {
      const data = await api.getProyecto(id);
      setProyecto(data.proyecto);
      setNotas(data.notas || {});
      setAnswers(data.respuestas || {});
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  const saveToServer = useCallback(async (preguntaId, payload) => {
    setSaving(true);
    try {
      await api.saveRespuesta(id, preguntaId, payload);
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch (e) { console.error(e); }
    finally { setSaving(false); }
  }, [id]);

  const debouncedSave = useDebounce(saveToServer, 600);

  function setNota(preguntaId, nota) {
    setNotas(prev => ({ ...prev, [preguntaId]: nota }));
    saveToServer(preguntaId, { nota });
  }

  function setAnswer(preguntaId, respuesta) {
    setAnswers(prev => ({ ...prev, [preguntaId]: respuesta }));
    debouncedSave(preguntaId, { respuesta });
  }

  function getPorDim(dim) { return PREGUNTAS.filter(p => p.dim === dim); }
  function countDone(dim) { return getPorDim(dim).filter(q => answers[q.id] || notas[q.id]).length; }
  function totalQ(dim) { return getPorDim(dim).length; }
  const totalDone = PREGUNTAS.filter(q => answers[q.id] || notas[q.id]).length;
  const totalQ_all = PREGUNTAS.length;

  function nextQ() {
    const qs = getPorDim(currentDim);
    if (currentIdx < qs.length - 1) { setCurrentIdx(currentIdx + 1); }
    else {
      const di = DIMS_ORDER.indexOf(currentDim);
      if (di < DIMS_ORDER.length - 1) { setCurrentDim(DIMS_ORDER[di + 1]); setCurrentIdx(0); }
      else { setView('score'); }
    }
  }

  function prevQ() {
    if (currentIdx > 0) { setCurrentIdx(currentIdx - 1); }
    else {
      const di = DIMS_ORDER.indexOf(currentDim);
      if (di > 0) {
        const prevDim = DIMS_ORDER[di - 1];
        setCurrentDim(prevDim);
        setCurrentIdx(getPorDim(prevDim).length - 1);
      }
    }
  }

  function exportCSV() {
    const rows = [['ID','Dimensión','Bloque','Tipo','Pregunta','Evaluable','Peso','Respuesta','Nota','Semáforo']];
    PREGUNTAS.forEach(q => {
      const n = notas[q.id] || 0;
      rows.push([q.id, q.dim, q.bloque, q.tipo, `"${q.pregunta.replace(/"/g,"'")}"`,
        q.ev ? 'Sí' : 'No', q.peso || 0, `"${(answers[q.id] || '').replace(/"/g,"'")}"`,
        q.ev ? (n || '') : 'N/A', q.ev ? SEMAFORO(n) : 'N/A']);
    });
    const csv = rows.map(r => r.join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = `diagnostico_${proyecto?.empresa || 'nv'}_${new Date().toISOString().slice(0,10)}.csv`;
    a.click(); URL.revokeObjectURL(url);
  }

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
      <span className="spinner" />
    </div>
  );

  const scores = calcScores(notas);

  return (
    <div style={{ maxWidth: 780, margin: '0 auto', padding: '1rem 1rem 4rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '1rem', flexWrap: 'wrap' }}>
        <button className="btn sm" onClick={() => navigate('/')}>
          <i className="ti ti-arrow-left" aria-hidden="true" /> Proyectos
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600, fontSize: 15 }}>{proyecto?.nombre}</div>
          <div style={{ fontSize: 12, color: '#64748b' }}>{proyecto?.empresa}{proyecto?.obra ? ` — ${proyecto?.obra}` : ''}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {saving && <span style={{ fontSize: 12, color: '#64748b' }}>Guardando…</span>}
          {saved && !saving && <span style={{ fontSize: 12, color: '#16a34a' }}><i className="ti ti-check" /> Guardado</span>}
          <span style={{ fontSize: 12, color: '#64748b' }}>{totalDone} / {totalQ_all}</span>
        </div>
      </div>

      {/* Progress bar */}
      <div style={{ height: 5, background: '#e2e8f0', borderRadius: 99, marginBottom: '1rem', overflow: 'hidden' }}>
        <div style={{ height: '100%', background: '#2563eb', borderRadius: 99, width: `${(totalDone / totalQ_all * 100).toFixed(1)}%`, transition: 'width 0.3s' }} />
      </div>

      {/* Dim tabs */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: '1rem', alignItems: 'center' }}>
        {DIMS_ORDER.map(dim => {
          const done = countDone(dim), tot = totalQ(dim);
          const isActive = currentDim === dim && view !== 'score';
          const isDone = done === tot;
          return (
            <button key={dim} onClick={() => { setCurrentDim(dim); setCurrentIdx(0); setView('guided'); }}
              style={{
                padding: '5px 12px', fontSize: 12, borderRadius: 99, border: '1px solid',
                borderColor: isActive ? '#2563eb' : isDone ? '#86efac' : '#e2e8f0',
                background: isActive ? '#2563eb' : isDone ? '#f0fdf4' : 'white',
                color: isActive ? 'white' : isDone ? '#15803d' : '#64748b',
                cursor: 'pointer', fontFamily: 'inherit'
              }}>
              {dim} {isDone ? '✓' : `${done}/${tot}`}
            </button>
          );
        })}
        <button onClick={() => setView('score')} style={{
          marginLeft: 'auto', padding: '5px 14px', fontSize: 12, borderRadius: 99,
          border: '1px solid', borderColor: view === 'score' ? '#2563eb' : '#e2e8f0',
          background: view === 'score' ? '#2563eb' : 'white',
          color: view === 'score' ? 'white' : '#64748b', cursor: 'pointer', fontFamily: 'inherit'
        }}>
          <i className="ti ti-chart-bar" aria-hidden="true" /> Scorecard
        </button>
        {view !== 'score' && (
          <div style={{ display: 'flex', gap: 4 }}>
            {['guided','list'].map(v => (
              <button key={v} onClick={() => setView(v)} style={{
                padding: '5px 10px', fontSize: 12, borderRadius: 6,
                border: '1px solid', borderColor: view === v ? '#0f172a' : '#e2e8f0',
                background: view === v ? '#f1f5f9' : 'white',
                color: view === v ? '#0f172a' : '#64748b', cursor: 'pointer', fontFamily: 'inherit'
              }}>
                {v === 'guided' ? '↕ Una a una' : '☰ Lista'}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* GUIDED VIEW */}
      {view === 'guided' && (() => {
        const qs = getPorDim(currentDim);
        const idx = Math.min(currentIdx, qs.length - 1);
        const q = qs[idx];
        const nota = notas[q.id] || 0;
        const anclas = [q.a1, q.a2, q.a3, q.a4];
        return (
          <div className="card">
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
              <span className={`badge ${TIPO_BADGE[q.tipo]}`}>{TIPO_LABEL[q.tipo]}</span>
              {q.ev && <span className="badge" style={{ background: q.peso >= 5 ? '#fef2f2' : q.peso >= 4 ? '#fff7ed' : '#f1f5f9', color: q.peso >= 5 ? '#991b1b' : q.peso >= 4 ? '#9a3412' : '#64748b', borderColor: q.peso >= 5 ? '#fca5a5' : q.peso >= 4 ? '#fdba74' : '#cbd5e1' }}>Peso {q.peso}</span>}
              <span style={{ fontSize: 12, color: '#94a3b8' }}>P{q.id} — {q.bloque}</span>
              <span style={{ fontSize: 12, color: '#94a3b8', marginLeft: 'auto' }}>{idx + 1} / {qs.length}</span>
            </div>

            <div style={{ fontSize: 16, fontWeight: 500, lineHeight: 1.5, marginBottom: 16 }}>{q.pregunta}</div>

            {q.ev && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, marginBottom: 12 }}>
                  {[1,2,3,4].map(n => (
                    <button key={n} onClick={() => setNota(q.id, n)} style={{
                      padding: '10px 6px', borderRadius: 8, border: '2px solid',
                      borderColor: nota === n ? NOTA_COLORS[n] : '#e2e8f0',
                      background: nota === n ? NOTA_COLORS[n] : 'white',
                      color: nota === n ? 'white' : '#64748b',
                      cursor: 'pointer', textAlign: 'center', fontFamily: 'inherit', transition: 'all 0.15s'
                    }}>
                      <div style={{ fontSize: 20, fontWeight: 600 }}>{n}</div>
                      <div style={{ fontSize: 10, marginTop: 2 }}>{ANCLA_LABELS[n-1]}</div>
                    </button>
                  ))}
                </div>
                {nota > 0 && (
                  <div style={{ padding: '10px 14px', borderRadius: 8, marginBottom: 12, fontSize: 13, lineHeight: 1.5, borderLeft: `3px solid ${NOTA_COLORS[nota]}`, background: NOTA_BG[nota] }}>
                    {anclas[nota - 1]}
                  </div>
                )}
              </>
            )}
            {!q.ev && <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 8, padding: '4px 10px', background: '#f1f5f9', borderRadius: 6, display: 'inline-block' }}>Pregunta de contexto — solo registra la respuesta</div>}

            <label style={{ marginBottom: 4 }}>{q.ev ? 'Respuesta / Evidencia observada:' : 'Respuesta:'}</label>
            <textarea
              placeholder={q.ev ? 'Escribe la respuesta del entrevistado o lo observado en terreno...' : 'Registra el dato de contexto...'}
              defaultValue={answers[q.id] || ''}
              key={q.id}
              onChange={e => setAnswer(q.id, e.target.value)}
              style={{ marginBottom: 12 }}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button className="btn" onClick={prevQ} disabled={currentDim === 'CTX' && currentIdx === 0}>
                <i className="ti ti-arrow-left" aria-hidden="true" /> Anterior
              </button>
              <span style={{ fontSize: 12, color: '#94a3b8' }}>{DIM_META[currentDim].name}</span>
              <button className="btn primary" onClick={nextQ}>
                {currentDim === 'D6' && currentIdx === qs.length - 1 ? 'Ver scorecard →' : 'Siguiente →'}
              </button>
            </div>
          </div>
        );
      })()}

      {/* LIST VIEW */}
      {view === 'list' && (() => {
        const qs = getPorDim(currentDim);
        return (
          <div>
            <div style={{ fontSize: 14, fontWeight: 500, color: '#64748b', marginBottom: 12 }}>
              {DIM_META[currentDim].name} — {qs.length} preguntas
            </div>
            {qs.map(q => {
              const nota = notas[q.id] || 0;
              const anclas = [q.a1, q.a2, q.a3, q.a4];
              return (
                <div key={q.id} className="card" style={{ marginBottom: 10, borderLeft: `3px solid ${nota > 0 ? NOTA_COLORS[nota] : '#e2e8f0'}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 8 }}>
                    <div style={{ flex: 1 }}>
                      <span className={`badge ${TIPO_BADGE[q.tipo]}`} style={{ marginRight: 6 }}>{q.tipo}</span>
                      <span style={{ fontSize: 12, color: '#94a3b8' }}>P{q.id}</span>
                      <div style={{ fontWeight: 500, fontSize: 14, marginTop: 6, lineHeight: 1.4 }}>{q.pregunta}</div>
                    </div>
                    {q.ev && <div style={{ fontSize: 22, fontWeight: 600, color: nota > 0 ? NOTA_COLORS[nota] : '#cbd5e1', flexShrink: 0 }}>{nota || '—'}</div>}
                  </div>
                  {q.ev && (
                    <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                      {[1,2,3,4].map(n => (
                        <button key={n} onClick={() => setNota(q.id, n)} style={{
                          flex: 1, padding: '6px', borderRadius: 6, border: '2px solid',
                          borderColor: nota === n ? NOTA_COLORS[n] : '#e2e8f0',
                          background: nota === n ? NOTA_COLORS[n] : 'white',
                          color: nota === n ? 'white' : '#94a3b8',
                          cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 600
                        }}>{n}</button>
                      ))}
                    </div>
                  )}
                  {nota > 0 && q.ev && (
                    <div style={{ fontSize: 12, color: '#64748b', padding: '6px 10px', background: NOTA_BG[nota], borderRadius: 6, marginBottom: 8 }}>
                      {anclas[nota - 1]}
                    </div>
                  )}
                  <textarea
                    placeholder={q.ev ? 'Respuesta / Evidencia...' : 'Dato de contexto...'}
                    defaultValue={answers[q.id] || ''}
                    key={q.id}
                    onChange={e => setAnswer(q.id, e.target.value)}
                    style={{ minHeight: 56 }}
                  />
                </div>
              );
            })}
          </div>
        );
      })()}

      {/* SCORECARD VIEW */}
      {view === 'score' && (() => {
        const { dims, global } = scores;
        const hallazgosActivos = HALLAZGOS.filter(h => h.cond(dims, notas));
        return (
          <div>
            {/* Global */}
            <div className="card" style={{ border: '2px solid #2563eb', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 13, color: '#64748b' }}>Score global ponderado</div>
                  <div style={{ fontSize: 40, fontWeight: 700, color: SEM_COLOR(global) }}>
                    {global > 0 ? global.toFixed(2) : '—'}
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 500, color: SEM_COLOR(global) }}>{SEMAFORO(global)}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 12, color: '#94a3b8' }}>Preguntas evaluadas</div>
                  <div style={{ fontSize: 24, fontWeight: 600 }}>
                    {PREGUNTAS.filter(q => q.ev && notas[q.id]).length} / {PREGUNTAS.filter(q => q.ev).length}
                  </div>
                </div>
              </div>
            </div>

            {/* Dim scores */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
              {['D1','D2','D3','D4','D5','D6'].map(dim => {
                const s = dims[dim] || 0;
                return (
                  <div key={dim} className="card" style={{ cursor: 'pointer' }} onClick={() => { setCurrentDim(dim); setCurrentIdx(0); setView('guided'); }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <span style={{ fontSize: 11, fontWeight: 600, color: 'white', background: DIM_META[dim].color, padding: '2px 8px', borderRadius: 99 }}>{dim}</span>
                        <div style={{ fontSize: 12, color: '#64748b', marginTop: 4, lineHeight: 1.3 }}>{DIM_META[dim].name}</div>
                      </div>
                      <div style={{ fontSize: 26, fontWeight: 700, color: SEM_COLOR(s) }}>{s > 0 ? s.toFixed(2) : '—'}</div>
                    </div>
                    <div style={{ marginTop: 8 }}>
                      <div style={{ height: 4, background: '#e2e8f0', borderRadius: 99, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${s > 0 ? (s / 4 * 100).toFixed(0) : 0}%`, background: SEM_COLOR(s), borderRadius: 99, transition: 'width 0.5s' }} />
                      </div>
                      <div style={{ fontSize: 11, color: SEM_COLOR(s), marginTop: 3, fontWeight: 500 }}>{SEMAFORO(s)}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Hallazgos */}
            {hallazgosActivos.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontWeight: 500, fontSize: 15, marginBottom: 10 }}>Hallazgos activados ({hallazgosActivos.length})</div>
                {hallazgosActivos.map(h => (
                  <div key={h.cod} style={{ padding: '10px 14px', borderRadius: 8, marginBottom: 8, borderLeft: `3px solid ${h.sev === 'Crítica' ? '#dc2626' : '#ea580c'}`, background: h.sev === 'Crítica' ? '#fef2f2' : '#fff7ed' }}>
                    <div style={{ fontWeight: 600, fontSize: 12, color: h.sev === 'Crítica' ? '#991b1b' : '#9a3412', marginBottom: 3 }}>{h.cod} — {h.sev}</div>
                    <div style={{ fontSize: 13, lineHeight: 1.5 }}>{h.desc}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Export */}
            <button className="btn primary" style={{ width: '100%', justifyContent: 'center', padding: 11 }} onClick={exportCSV}>
              <i className="ti ti-download" aria-hidden="true" /> Exportar diagnóstico (.csv)
            </button>
          </div>
        );
      })()}
    </div>
  );
}
