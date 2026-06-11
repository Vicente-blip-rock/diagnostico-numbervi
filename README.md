# NumberVi — Herramienta de Diagnóstico de Madurez v2.0

Aplicación web para aplicar el Modelo de Madurez NumberVi durante diagnósticos de sistemas de producción en empresas constructoras.

## Stack

- **Frontend**: React + Vite (deploy en Railway)
- **Backend**: Node.js + Express (deploy en Railway)
- **Base de datos**: PostgreSQL en Neon

---

## Deploy en Railway — paso a paso

### 1. Crear la base de datos en Neon

1. Ir a https://neon.tech y crear un proyecto gratuito.
2. Copiar la `DATABASE_URL` (formato: `postgresql://user:pass@host/db?sslmode=require`).

---

### 2. Deploy del Backend en Railway

1. Ir a https://railway.app → New Project → Deploy from GitHub Repo.
2. Apuntar al repositorio, seleccionar la carpeta `/backend` como raíz (o usar un repo separado).
3. En **Variables de entorno**, agregar:

```
DATABASE_URL=postgresql://...    ← copiada de Neon
JWT_SECRET=un_secreto_largo_aleatorio_min_32_chars
PORT=3001
FRONTEND_URL=https://tu-frontend.railway.app
```

4. Railway detecta el `railway.toml` y arranca con `npm start`.
5. Copiar la URL pública del backend (ej: `https://diagnostico-backend.railway.app`).

---

### 3. Deploy del Frontend en Railway

1. New Project → Deploy from GitHub Repo → carpeta `/frontend`.
2. En **Variables de entorno**, agregar:

```
VITE_API_URL=https://diagnostico-backend.railway.app/api
```

3. Railway ejecuta `npm run build` y sirve el `dist/` con `serve`.
4. Copiar la URL pública del frontend.

---

### 4. Actualizar CORS en el backend

En las variables de entorno del backend, actualizar:
```
FRONTEND_URL=https://tu-frontend.railway.app
```

---

### 5. Crear tu cuenta (primera vez)

1. Abrir la URL del frontend.
2. Hacer clic en **"Primera vez — crear cuenta"**.
3. Ingresar tu email, contraseña y nombre.
4. Iniciar sesión.

> Esta opción solo funciona una vez. Si ya existe un usuario, el endpoint de setup retorna error 403.

---

## Estructura del proyecto

```
diagnostico-numbervi/
├── backend/
│   ├── src/
│   │   ├── db/
│   │   │   ├── pool.js          ← conexión PostgreSQL
│   │   │   └── schema.js        ← creación de tablas al arrancar
│   │   ├── middleware/
│   │   │   └── auth.js          ← validación JWT
│   │   ├── routes/
│   │   │   ├── auth.js          ← /api/auth/login y /setup
│   │   │   ├── proyectos.js     ← CRUD de diagnósticos
│   │   │   └── respuestas.js    ← guardar respuestas por pregunta
│   │   └── index.js             ← servidor Express
│   ├── .env.example
│   ├── package.json
│   └── railway.toml
│
└── frontend/
    ├── src/
    │   ├── data/
    │   │   └── preguntas.js     ← banco completo de 65 preguntas + lógica de scores
    │   ├── pages/
    │   │   ├── Login.jsx        ← login + setup inicial
    │   │   ├── Dashboard.jsx    ← lista de proyectos
    │   │   └── Diagnostico.jsx  ← app principal (guiada + lista + scorecard)
    │   ├── api.js               ← cliente HTTP con JWT
    │   ├── AuthContext.jsx      ← contexto de autenticación
    │   ├── index.css            ← estilos globales
    │   └── main.jsx             ← entry point
    ├── index.html
    ├── vite.config.js
    ├── .env.example
    ├── package.json
    └── railway.toml
```

---

## Desarrollo local

### Backend
```bash
cd backend
cp .env.example .env        # editar con tus credenciales
npm install
npm run dev
```

### Frontend
```bash
cd frontend
cp .env.example .env        # VITE_API_URL=http://localhost:3001/api
npm install
npm run dev
```

---

## Funcionalidades

- **Login con JWT** — sesión de 30 días, un solo usuario
- **Dashboard** — lista de diagnósticos con score global y semáforo
- **Nuevo diagnóstico** — nombre, empresa y obra
- **Vista guiada** — una pregunta a la vez, anclas visibles, autoguardado
- **Vista lista** — todas las preguntas de una dimensión juntas
- **Scorecard** — score por dimensión, score global, hallazgos H01-H15 automáticos
- **Exportar CSV** — descarga todas las preguntas con respuestas y notas

---

## Propiedad intelectual

El Modelo de Madurez NumberVi v2.0, el banco de preguntas, las anclas de puntuación, las reglas de hallazgo y la metodología son propiedad exclusiva de NumberVi / Vi Torrealba. Uso interno únicamente.
