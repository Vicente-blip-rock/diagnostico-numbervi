import { Router } from 'express';
import pool from '../db/pool.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

// GET /api/proyectos — listar todos
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT p.*,
        COUNT(r.id) FILTER (WHERE r.respuesta IS NOT NULL OR r.nota IS NOT NULL) AS respondidas,
        COUNT(r.id) FILTER (WHERE r.nota IS NOT NULL) AS evaluadas,
        ROUND(AVG(r.nota) FILTER (WHERE r.nota IS NOT NULL), 2) AS avg_nota
      FROM proyectos p
      LEFT JOIN respuestas r ON r.proyecto_id = p.id
      GROUP BY p.id
      ORDER BY p.created_at DESC
    `);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/proyectos — crear
router.post('/', async (req, res) => {
  try {
    const { nombre, empresa, obra } = req.body;
    if (!nombre || !empresa) return res.status(400).json({ error: 'Nombre y empresa requeridos' });
    const { rows } = await pool.query(
      'INSERT INTO proyectos (nombre, empresa, obra) VALUES ($1, $2, $3) RETURNING *',
      [nombre, empresa, obra || '']
    );
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/proyectos/:id — detalle con respuestas
router.get('/:id', async (req, res) => {
  try {
    const { rows: pRows } = await pool.query('SELECT * FROM proyectos WHERE id = $1', [req.params.id]);
    if (!pRows.length) return res.status(404).json({ error: 'Proyecto no encontrado' });
    const { rows: rRows } = await pool.query(
      'SELECT pregunta_id, respuesta, nota FROM respuestas WHERE proyecto_id = $1',
      [req.params.id]
    );
    const respuestas = {};
    const notas = {};
    rRows.forEach(r => {
      if (r.respuesta) respuestas[r.pregunta_id] = r.respuesta;
      if (r.nota) notas[r.pregunta_id] = r.nota;
    });
    res.json({ proyecto: pRows[0], respuestas, notas });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// PUT /api/proyectos/:id — actualizar metadatos
router.put('/:id', async (req, res) => {
  try {
    const { nombre, empresa, obra, estado } = req.body;
    const { rows } = await pool.query(
      `UPDATE proyectos SET nombre=COALESCE($1,nombre), empresa=COALESCE($2,empresa),
       obra=COALESCE($3,obra), estado=COALESCE($4,estado), updated_at=NOW()
       WHERE id=$5 RETURNING *`,
      [nombre, empresa, obra, estado, req.params.id]
    );
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// DELETE /api/proyectos/:id
router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM proyectos WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

export default router;
