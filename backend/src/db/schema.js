import pool from './pool.js';

export async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS proyectos (
      id SERIAL PRIMARY KEY,
      nombre TEXT NOT NULL,
      empresa TEXT NOT NULL,
      obra TEXT,
      fecha_inicio DATE DEFAULT CURRENT_DATE,
      estado TEXT DEFAULT 'en_curso',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS respuestas (
      id SERIAL PRIMARY KEY,
      proyecto_id INTEGER NOT NULL REFERENCES proyectos(id) ON DELETE CASCADE,
      pregunta_id INTEGER NOT NULL,
      respuesta TEXT,
      nota INTEGER CHECK (nota >= 1 AND nota <= 4),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(proyecto_id, pregunta_id)
    );

    CREATE TABLE IF NOT EXISTS usuarios (
      id SERIAL PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      nombre TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
  console.log('DB inicializada');
}
