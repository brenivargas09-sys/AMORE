# AMORE — PWA

Página web progresiva de **AMORA STUDIO / AMORE**: portada, catálogo, acceso de clientes, paneles por rol, mapa, modo oscuro, splash, notificaciones in-app y soporte offline mediante Service Worker.

## Contenido

- `index.html`: portada pública, splash, mapa y navegación.
- `login.html`: acceso y registro.
- `panel-cliente.html` / `panel-admin.html`: paneles por rol.
- `styles.css`, `cuenta.css`, `cuenta-tema.js`: diseño responsive y modo oscuro.
- `api-service.js`: cliente de API REST, JWT, caché local y cola offline.
- `sw.js`: Service Worker v58 con caché `amora-studio-cache-v58`.
- `manifest.json`: configuración PWA (iconos, colores, standalone).
- `fotos/`, `musica/`, `tienda/`, `publica/`, `ejemplo-boda/`, `icons/`: recursos visuales y multimedia.

> Este repositorio contiene únicamente la PWA/frontend. El backend Node.js/Express y sus credenciales no se incluyen.

## Ejecución local

1. Colocar esta carpeta en `C:\xampp\htdocs\AMORE` (o servirla con cualquier servidor estático).
2. Iniciar el backend API en `http://localhost:3000` si se desean usar login, solicitudes y notificaciones.
3. Abrir `http://localhost/AMORE/`.

## Configuración de API

`api-service.js` usa:

```js
const API_BASE = window.AMORA_API_BASE || 'http://localhost:3000/api';
```

Para un entorno publicado, definir `window.AMORA_API_BASE` antes de cargar `api-service.js` con la URL real del backend.

## Notas

- El modo oscuro se guarda en `localStorage['amora-tema']`.
- El splash de sesión usa `sessionStorage['amora-splash-visto']`.
- La cola offline usa `localStorage['amora_offline_queue']`.
- Las credenciales de demostración local no deben publicarse ni usarse en producción.
