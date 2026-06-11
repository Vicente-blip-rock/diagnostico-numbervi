import { Router } from 'express';
import pool from '../db/pool.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router({ mergeParams: true });
router.use(authMiddleware);

// PUT /api/proyectos/:id/respuestas/:preguntaId — upsert una respuesta
router.put('/:preguntaId', async (req, res) => {
  try {
    const { preguntaId } = req.params;
    const proyectoId = req.params.id;
    const { respuesta, nota } = req.body;
    await pool.query(`
      INSERT INTO respuestas (proyecto_id, pregunta_id, respuesta, nota, updated_at)
      VALUES ($1, $2, $3, $4, NOW())
      ON CONFLICT (proyecto_id, pregunta_id)
      DO UPDATE SET
        respuesta = COALESCE(EXCLUDED.respuesta, respuestas.respuesta),
        nota = COALESCE(EXCLUDED.nota, respuestas.nota),
        updated_at = NOW()
    `, [proyectoId, preguntaId, respuesta ?? null, nota ?? null]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// PUT /api/proyectos/:id/respuestas/bulk — guardar múltiples a la vez
router.put('/bulk', async (req, res) => {
  try {
    const proyectoId = req.params.id;
    const { cambios } = req.body; // [{pregunta_id, respuesta, nota}]
    if (!cambios?.length) return res.json({ ok: true });
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (const c of cambios) {
        await client.query(`
          INSERT INTO respuestas (proyecto_id, pregunta_id, respuesta, nota, updated_at)
          VALUES ($1, $2, $3, $4, NOW())
          ON CONFLICT (proyecto_id, pregunta_id)
          DO UPDATE SET
            respuesta = COALESCE(EXCLUDED.respuesta, respuestas.respuesta),
            nota = COALESCE(EXCLUDED.nota, respuestas.nota),
            updated_at = NOW()
        `, [proyectoId, c.pregunta_id, c.respuesta ?? null, c.nota ?? null]);
      }
      await client.query('COMMIT');
      res.json({ ok: true });
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally { client.release(); }
  } catch (e) { res.status(500).json({ error: e.message }); }
});

export default router;
