# EVOLVIA

EVOLVIA es una plataforma de entrenamiento físico personalizado: perfil corporal, seguimiento de peso y medidas, generación automática de rutinas con un motor propio, y reproductor de entrenamiento guiado.

Monorepo con npm workspaces:

```
ejericios/
├── backend/     API REST (Express + Prisma + SQLite/Postgres)
├── frontend/    SPA (React + Vite + Tailwind + Recharts)
└── start-dev.bat  Arranque de todo el entorno en Windows
```

## Requisitos

- **Node.js >= 20** (probado con Node 24)
- **npm** (incluido con Node)

## Arranque rápido (Windows)

Doble clic en **`start-dev.bat`** (o ejecutarlo desde la terminal). Hace todo automáticamente:

1. Instala dependencias del monorepo.
2. Genera el cliente Prisma, sincroniza el esquema (`db push`) y ejecuta el seed con cuentas demo.
3. Abre el backend (`http://localhost:4000`) y el frontend (`http://localhost:5173`) en ventanas de terminal separadas.
4. Espera a que el backend responda en `/api/health` y abre el navegador.

Para detener: cierra las dos ventanas de terminal.

## Arranque manual

```bash
npm install                 # desde la raíz
npm run db:setup            # prisma generate + db push + seed
npm run dev                 # backend + frontend a la vez (concurrently)
```

O en terminales separadas:

```bash
npm run dev:backend         # http://localhost:4000
npm run dev:frontend        # http://localhost:5173
```

## Cuentas demo

El seed crea 5 cuentas con perfil completo (onboarding hecho, medidas, rutinas y peso de ejemplo). **Contraseña de todas: `demo12345`**

| Cuenta | Email | Perfil |
| --- | --- | --- |
| Principiante | `demo.principiante@fitbody.app` | Hombre 24 años, nivel principiante, objetivo fuerza |
| Intermedio | `demo.intermedio@fitbody.app` | Mujer 29 años, nivel intermedio, objetivo pérdida de grasa |
| Avanzado | `demo.avanzado@fitbody.app` | Hombre 31 años, nivel avanzado, objetivo hipertrofia |
| Adulto mayor | `demo.adulto.mayor@fitbody.app` | Mujer 58 años, nivel principiante, bajo impacto |
| Mujer | `demo.mujer@fitbody.app` | Mujer 27 años, nivel intermedio, definición |

También puedes crear tu propia cuenta desde **Regístrate** (se pide onboarding de 8 pasos al entrar).

## Scripts

| Comando (raíz) | Descripción |
| --- | --- |
| `npm run dev` | Backend + frontend juntos con `concurrently` |
| `npm run dev:backend` | Backend con recarga (`tsx watch`) en :4000 |
| `npm run dev:frontend` | Frontend Vite en :5173 (proxy `/api` → :4000) |
| `npm run build` | Compila backend (`tsc`) y frontend (`vite build`) |
| `npm test` | Suite de tests del backend (Vitest + Supertest) |
| `npm run db:setup` | `prisma generate` + `db push` + seed |

## Configuración

La configuración del backend está en `backend/.env`:

```
PORT=4000
NODE_ENV=development
DATABASE_URL="file:./dev.db"
JWT_ACCESS_SECRET=...
JWT_REFRESH_SECRET=...
JWT_ACCESS_EXPIRES="15m"
JWT_REFRESH_EXPIRES="30d"
CORS_ORIGIN="http://localhost:5173"
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=120
```

### Migrar a PostgreSQL (producción)

1. Cambia `DATABASE_URL` en `backend/.env` por la cadena de Postgres (p. ej. `postgresql://user:pass@localhost:5432/fitbody`).
2. `npm run prisma:migrate -w backend` para crear la migración inicial.
3. `npm run build` y arranca con `npm start -w backend`.

El esquema canónico está en `backend/prisma/schema.prisma`. Las rutas y el modelo de datos se alinean con él; no uses campos que no existan en el schema.

### CORS

El backend acepta orígenes separados por comas en `CORS_ORIGIN`. Para aceptar cualquier origen (necesario para la APK y cualquier PC), usa `*`.

## Desplegar en la nube (Render)

Así la app funciona desde cualquier PC o teléfono sin depender de este equipo:

1. Sube el repositorio a GitHub (o haz push de los cambios).
2. En [render.com](https://render.com) crea un **Blueprint** seleccionando el repo (usa `render.yaml`). O crea un **Web Service** manual:
   - **Build Command**: `npm ci --include=dev && node backend/scripts/deploy-schema.mjs && npm run build -w backend && npm run seed -w backend`
   - **Start Command**: `NODE_ENV=production npm start -w backend`
3. Crea una **base de datos PostgreSQL** en Render y copia su `Internal Database URL` como `DATABASE_URL` del servicio.
4. Define las variables de entorno:
   - `DATABASE_URL` (Postgres de Render)
   - `JWT_ACCESS_SECRET` y `JWT_REFRESH_SECRET` (valores largos y únicos)
   - `CORS_ORIGIN=*`
   - `UPLOADS_DIR=/tmp/uploads`
5. Render te dará una URL parecida a `https://fitbody-api.onrender.com`. Pruébala en `https://<url>/api/health`.

> Nota: en el plan gratuito los datos se guardan en la base de datos PostgreSQL; los archivos subidos son efímeros.

## Generar la APK de Android

Requiere [Android Studio](https://developer.android.com/studio) (o el SDK de Android) y Node 20+.

1. Crea el frontend apuntando al backend desplegado:
   ```bash
   npm run build -w frontend
   ```
2. Sincroniza y abre Android Studio:
   ```bash
   npm run apk:open -w frontend
   ```
3. En Android Studio: **Build → Build Bundle(s)/APK(s) → Build APK(s)**. La APK queda en `frontend/android/app/build/outputs/apk/debug/`.

Instala la APK en el teléfono. Al abrirla por primera vez, en la pantalla de inicio de sesión toca **"Configurar servidor"** y escribe la URL del backend desplegado (p. ej. `https://fitbody-api.onrender.com`). La app recuerda esa dirección.

También puedes fijar la URL en tiempo de compilación para que no haya que configurarla a mano:
```bash
VITE_API_URL=https://fitbody-api.onrender.com npm run apk:build -w frontend
```
Y en `frontend/android/app/build/outputs/apk/debug/` aparecerá `app-debug.apk`.

> Si solo quieres probar dentro de tu red local (mismo WiFi): deja el backend corriendo en este PC (`npm run dev:backend`), pon `CORS_ORIGIN=*` en `backend/.env`, y configura la app con `http://<IP-de-este-PC>:4000` (ej: `http://192.168.1.20:4000`).

## Autenticación

- JWT de acceso (15 min) + refresh token rotativo (30 días, almacenado con hash en BD, con `jti` aleatorio).
- El cliente guarda los tokens en `localStorage` y renueva el acceso automáticamente al recibir 401.
- Rate limiting por IP en login/registro (30 intentos / 15 min) y en la API general (120 / min).

## Módulos de la API

Autenticación (`/auth`), perfil (`/profile`), onboarding (`/profile/onboard`), peso (`/weight`), medidas (`/measurements`), objetivos (`/goals`), planes de entrenamiento (`/workouts`), generación de rutinas (`/workouts/generate`), sesiones y historial (`/workouts/session/:id/complete`, `/workouts/history/all`), calendario (`/calendar`), equipamiento (`/equipment`), exportación CSV/JSON (`/export/:resource`), progreso y reportes (`/progress`, `/dashboard`), estado diario (`/daily-state`), alertas (`/alerts`), salud (`/health`).

## Frontend

Páginas: Login, Registro, Onboarding (8 pasos), Dashboard, Cuerpo (silueta interactiva), Medidas, Peso, Evolución, Rutinas, Detalle de rutina, Entrenar (reproductor con cronómetro y registro de series), Historial, Objetivos, Calendario, Ajustes, Perfil.

Aviso: la información de salud es confidencial y la app no reemplaza el consejo médico profesional.
