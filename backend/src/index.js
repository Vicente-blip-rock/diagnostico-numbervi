import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { initDB } from './db/schema.js';
import authRoutes from './routes/auth.js';
import proyectosRoutes from './routes/proyectos.js';
import respuestasRoutes from './routes/respuestas.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/proyectos', proyectosRoutes);
app.use('/api/proyectos/:id/respuestas', respuestasRoutes);

app.get('/health', (_, res) => res.json({ ok: true, ts: new Date().toISOString() }));

initDB().then(() => {
  app.listen(PORT, () => console.log(`Backend corriendo en puerto ${PORT}`));
}).catch(e => { console.error('Error DB:', e); process.exit(1); });
