# AMORE — PWA + API

Aplicación web progresiva de **AMORA STUDIO / AMORE** con su **API REST** (Node.js + Express). Incluye portada, catálogo, acceso de clientes, paneles por rol, mapa, modo oscuro, splash, notificaciones, datos remotos y soporte offline mediante Service Worker.

## Estructura

### Frontend / PWA

- `index.html`: portada pública, splash, mapa y navegación.
- `login.html`: acceso y registro.
- `panel-cliente.html` / `panel-admin.html`: paneles por rol.
- `styles.css`, `cuenta.css`, `cuenta-tema.js`: diseño responsive y modo oscuro.
- `api-service.js`: cliente de API REST, JWT, caché local y cola offline.
- `sw.js`: Service Worker v58 con caché `amora-studio-cache-v58`.
- `manifest.json`: configuración PWA (iconos, colores, standalone).
- `fotos/`, `musica/`, `tienda/`, `publica/`, `ejemplo-boda/`, `icons/`: recursos visuales y multimedia.

### Backend / API (`backend/`)

- `server.js`: API REST con **Supabase/PostgreSQL** (datos remotos).
- `server-local.js`: misma API con **SQLite** local (`node:sqlite`), sin credenciales externas.
- `start.js`: elige automáticamente el modo (`supabase`, `local` o `auto`).
- `crear-admin.js`: crea o promueve un administrador en Supabase.
- `package.json`: dependencias y scripts (`npm start`).
- `.env.example`: plantilla de configuración (sin secretos reales).
- `amora-studio-postman-collection.json`: colección de pruebas de la API.

> El archivo `.env`, la base de datos y las dependencias (`node_modules`) **no** se incluyen en el repositorio. Deben crearse localmente.

## Funcionalidades incluidas

| Funcionalidad | Dónde está |
|---|---|
| API REST | `backend/server.js`, `backend/server-local.js`, `api-service.js` |
| Notificaciones | endpoints en `backend/server-local.js`, UI en `app.js` y paneles |
| Splash | `index.html`, `styles.css` |
| Datos remotos | `backend/server.js` (Supabase), `api-service.js` |
| Offline | `sw.js`, cola `localStorage['amora_offline_queue']` |

## Backend: puesta en marcha

```bash
cd backend
npm install
copy .env.example .env    # Windows (o: cp .env.example .env)
# Editar .env con JWT_SECRET, ADMIN_EMAIL y ADMIN_PASSWORD
npm start                 # http://localhost:3000
```

- Modo local (SQLite): `DB_MODE=local`. La base se crea en `backend/data/amora-local.db`.
- Modo Supabase (datos remotos): definir `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` y `DATABASE_URL`.
- Modo automático: `DB_MODE=auto` usa Supabase si hay credenciales válidas; si no, SQLite.

## Frontend: ejecución local

1. Servir esta carpeta con un servidor estático o colocarla en `C:\xampp\htdocs\AMORE`.
2. Iniciar la API en `http://localhost:3000`.
3. Abrir `http://localhost/AMORE/`.

### Configuración de la API en el frontend

`api-service.js` usa:

```js
const API_BASE = window.AMORA_API_BASE || 'http://localhost:3000/api';
```

Para un entorno publicado, definir `window.AMORA_API_BASE` antes de cargar `api-service.js` con la URL real del backend.

## Dispositivos móviles

La PWA está adaptada a teléfonos y tabletas:

- **Diseño responsive** con media queries en `styles.css` y `cuenta.css` (puntos de quiebre en 520, 560, 640, 700, 960 y 980 px).
- **Paneles adaptados**: menú, tarjetas, tablas y botones se reorganizan en pantallas pequeñas.
- **Instalación como app**:
  - Android (Chrome): menú ⋮ → **Instalar aplicación** (o "Agregar a pantalla principal").
  - iPhone/iPad (Safari): botón **Compartir** → **Agregar a pantalla de inicio**.
- **Modo standalone**: `manifest.json` usa `display: standalone`, `orientation: any`, iconos `maskable` 192/512 y `theme_color`.
- **Metaetiquetas móviles** en las páginas principales: `mobile-web-app-capable`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style` y `apple-touch-icon`.
- **Soporte offline** en móvil: el Service Worker cachea la interfaz y la cola `amora_offline_queue` reintenta operaciones al recuperar conexión.
- **Notificaciones** visibles desde el panel del cliente también en pantallas pequeñas.

## Notas

- El modo oscuro se guarda en `localStorage['amora-tema']`.
- El splash de sesión usa `sessionStorage['amora-splash-visto']`.
- La cola offline usa `localStorage['amora_offline_queue']`.
- Las credenciales de demostración no deben usarse en producción: configurar `.env` con valores propios.
