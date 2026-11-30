/* ============================================================================
   AMORA STUDIO · Servicio API REST
   ============================================================================
   Conecta la PWA existente con el backend Node.js + Express + Supabase.
   El backend corre en http://localhost:3000 (Node) mientras XAMPP sirve
   la página en http://localhost/AMORE (Apache, puerto 80).
   ============================================================================ */

'use strict';

// URL del backend Node.js (configurable)
// En producción cambiar por: https://api.tudominio.com/api
const API_BASE = window.AMORA_API_BASE || 'http://localhost:3000/api';

/* ==========================================================================
   UTILIDADES DE SESIÓN
   ========================================================================== */

function obtenerToken() {
  if (typeof localStorage !== 'undefined') {
    return localStorage.getItem('amora_auth_token');
  }
  return null;
}

function guardarTokenEnLocalStorage(token) {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('amora_auth_token', token);
  }
}

function eliminarTokenDeLocalStorage() {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem('amora_auth_token');
    localStorage.removeItem('amora_user_profile');
  }
}

function obtenerPerfilDesdeLocalStorage() {
  if (typeof localStorage !== 'undefined') {
    const perfil = localStorage.getItem('amora_user_profile');
    if (perfil) {
      try { return JSON.parse(perfil); } catch (e) { return null; }
    }
  }
  return null;
}

function guardarPerfilEnLocalStorage(perfil) {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('amora_user_profile', JSON.stringify(perfil));
  }
}

/* ==========================================================================
   CACHÉ LOCAL (para consultas sin conexión)
   ========================================================================== */

function leerCache(clave) {
  try {
    return JSON.parse(localStorage.getItem(clave) || 'null');
  } catch (e) {
    return null;
  }
}

function guardarCache(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch (e) {
    /* cuota llena o modo privado: se ignora */
  }
}

/* ==========================================================================
   COLA OFFLINE
   ========================================================================== */

function leerColaOffline() {
  try {
    return JSON.parse(localStorage.getItem('amora_offline_queue') || '[]');
  } catch (e) {
    return [];
  }
}

function guardarColaOffline(cola) {
  localStorage.setItem('amora_offline_queue', JSON.stringify(cola));
}

function agregarAColaOffline(operacion, datos) {
  const cola = leerColaOffline();
  cola.push({
    id: 'op' + Date.now() + Math.random().toString(36).slice(2, 6),
    operacion,
    datos,
    fecha: new Date().toISOString()
  });
  guardarColaOffline(cola);
}

/* ==========================================================================
   AUTENTICACIÓN
   ========================================================================== */

async function apiRegister(email, password, fullName) {
  try {
    const response = await fetch(`${API_BASE}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, full_name: fullName })
    });
    const data = await response.json();
    if (response.ok) {
      guardarTokenEnLocalStorage(data.token);
      guardarPerfilEnLocalStorage(data.user);
      return { success: true, data };
    }
    return { success: false, error: data.error || 'Error en registro' };
  } catch (error) {
    console.error('[AMORA API] Error registro:', error);
    return { success: false, error: 'No se pudo conectar con el servidor' };
  }
}

async function apiLogin(email, password) {
  try {
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await response.json();
    if (response.ok) {
      guardarTokenEnLocalStorage(data.token);
      guardarPerfilEnLocalStorage(data.user);
      return { success: true, data };
    }
    return { success: false, error: data.error || 'Credenciales incorrectas' };
  } catch (error) {
    console.error('[AMORA API] Error login:', error);
    return { success: false, error: 'No se pudo conectar con el servidor' };
  }
}

async function apiGetPerfil() {
  try {
    const token = obtenerToken();
    if (!token) return { success: false, error: 'No hay sesión' };

    const response = await fetch(`${API_BASE}/auth/me`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await response.json();
    if (response.ok) {
      guardarPerfilEnLocalStorage(data.user);
      return { success: true, data };
    }
    if (response.status === 401 || response.status === 403) {
      eliminarTokenDeLocalStorage();
    }
    return { success: false, error: data.error || 'Sesión inválida' };
  } catch (error) {
    // Sin conexión: devolver perfil local si existe
    const perfilLocal = obtenerPerfilDesdeLocalStorage();
    if (perfilLocal) {
      return { success: true, data: { user: perfilLocal }, offline: true };
    }
    return { success: false, error: 'No se pudo conectar con el servidor' };
  }
}

function apiLogout() {
  const token = obtenerToken();
  if (token) {
    fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    }).catch(() => {});
  }
  eliminarTokenDeLocalStorage();
  return { success: true };
}

async function apiActualizarPerfil(fullName) {
  try {
    const token = obtenerToken();
    if (!token) return { success: false, error: 'No hay sesión' };

    const response = await fetch(`${API_BASE}/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ full_name: fullName })
    });
    const data = await response.json();
    if (response.ok) {
      const perfil = obtenerPerfilDesdeLocalStorage();
      if (perfil) {
        perfil.full_name = fullName;
        guardarPerfilEnLocalStorage(perfil);
      }
      return { success: true, data };
    }
    return { success: false, error: data.error || 'Error al actualizar' };
  } catch (error) {
    return { success: false, error: 'No se pudo conectar con el servidor' };
  }
}

/* ==========================================================================
   SOLICITUDES
   ========================================================================== */

async function apiCrearSolicitud(datos, encolarSiFalla = true) {
  // datos: { service_id, event_type, event_date, location, budget_range, details }
  try {
    const token = obtenerToken();
    if (!token) return { success: false, error: 'Inicia sesión para enviar tu solicitud' };

    const response = await fetch(`${API_BASE}/requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(datos)
    });
    const data = await response.json();
    if (response.ok) {
      return { success: true, data: { ...data, sincronizado: true } };
    }
    return { success: false, error: data.error || 'Error al crear la solicitud' };
  } catch (error) {
    // Guardar en cola offline (salvo cuando ya la está procesando la cola)
    if (encolarSiFalla) agregarAColaOffline('crear_solicitud', datos);
    return {
      success: false,
      offline: true,
      error: 'Sin conexión: tu solicitud quedó guardada y se enviará al reconectar'
    };
  }
}

async function apiMisSolicitudes() {
  try {
    const token = obtenerToken();
    if (!token) return { success: false, error: 'No hay sesión' };

    const response = await fetch(`${API_BASE}/requests`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await response.json();
    if (response.ok) {
      guardarCache('amora_cache_solicitudes', data);
      return { success: true, data };
    }
    return { success: false, error: data.error || 'Error al consultar' };
  } catch (error) {
    return {
      success: false,
      error: 'Sin conexión',
      offline: true,
      data: leerCache('amora_cache_solicitudes') || { solicitudes: [] }
    };
  }
}

async function apiCambiarEstadoSolicitud(requestId, nuevoEstado, observaciones) {
  try {
    const token = obtenerToken();
    if (!token) return { success: false, error: 'No hay sesión' };

    const response = await fetch(`${API_BASE}/requests/${requestId}/state`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ nuevo_estado: nuevoEstado, observaciones_admin: observaciones })
    });
    const data = await response.json();
    if (response.ok) return { success: true, data };
    return { success: false, error: data.error || 'Error al cambiar estado' };
  } catch (error) {
    return { success: false, error: 'Sin conexión', offline: true };
  }
}

async function apiTodasSolicitudesAdmin() {
  try {
    const token = obtenerToken();
    if (!token) return { success: false, error: 'No hay sesión' };

    const response = await fetch(`${API_BASE}/requests/admin`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await response.json();
    if (response.ok) {
      guardarCache('amora_cache_admin_solicitudes', data);
      return { success: true, data };
    }
    return { success: false, error: data.error || 'Error al consultar' };
  } catch (error) {
    return {
      success: false,
      error: 'Sin conexión',
      offline: true,
      data: leerCache('amora_cache_admin_solicitudes') || { solicitudes: [] }
    };
  }
}

async function apiClientesAdmin() {
  try {
    const token = obtenerToken();
    if (!token) return { success: false, error: 'No hay sesión' };

    const response = await fetch(`${API_BASE}/clientes`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await response.json();
    if (response.ok) {
      guardarCache('amora_cache_clientes', data);
      return { success: true, data };
    }
    return { success: false, error: data.error || 'Error al consultar clientes' };
  } catch (error) {
    return {
      success: false,
      error: 'Sin conexión',
      offline: true,
      data: leerCache('amora_cache_clientes') || { clientes: [] }
    };
  }
}

/* ==========================================================================
   CATÁLOGO DE SERVICIOS
   ========================================================================== */

async function apiConsultarServicios() {
  try {
    const response = await fetch(`${API_BASE}/services`);
    const data = await response.json();
    if (response.ok) {
      const servicios = data.servicios || data;
      guardarCache('amora_cache_servicios', servicios);
      return { success: true, data: servicios };
    }
    return { success: false, error: data.error || 'Error al consultar servicios' };
  } catch (error) {
    return {
      success: false,
      error: 'Sin conexión',
      offline: true,
      data: leerCache('amora_cache_servicios') || []
    };
  }
}

async function apiCrearServicio(servicio) {
  try {
    const token = obtenerToken();
    if (!token) return { success: false, error: 'No hay sesión' };

    const response = await fetch(`${API_BASE}/services`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(servicio)
    });
    const data = await response.json();
    if (response.ok) return { success: true, data };
    return { success: false, error: data.error || 'Error al crear servicio' };
  } catch (error) {
    return { success: false, error: 'Sin conexión' };
  }
}

async function apiToggleServicio(serviceId) {
  try {
    const token = obtenerToken();
    if (!token) return { success: false, error: 'No hay sesión' };

    const response = await fetch(`${API_BASE}/services/${serviceId}`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await response.json();
    if (response.ok) return { success: true, data };
    return { success: false, error: data.error || 'Error al actualizar servicio' };
  } catch (error) {
    return { success: false, error: 'Sin conexión' };
  }
}

async function apiTodosServiciosAdmin() {
  try {
    const token = obtenerToken();
    if (!token) return { success: false, error: 'No hay sesión' };

    const response = await fetch(`${API_BASE}/services/todos`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await response.json();
    if (response.ok) return { success: true, data };
    return { success: false, error: data.error || 'Error al consultar' };
  } catch (error) {
    return { success: false, error: 'Sin conexión' };
  }
}

/* ==========================================================================
   NOTIFICACIONES
   ========================================================================== */

async function apiMisNotificaciones() {
  try {
    const token = obtenerToken();
    if (!token) return { success: false, error: 'No hay sesión' };

    const response = await fetch(`${API_BASE}/notifications`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await response.json();
    if (response.ok) {
      guardarCache('amora_cache_notificaciones', data);
      return { success: true, data };
    }
    return { success: false, error: data.error || 'Error al consultar' };
  } catch (error) {
    return {
      success: false,
      error: 'Sin conexión',
      offline: true,
      data: leerCache('amora_cache_notificaciones') || { notificaciones: [] }
    };
  }
}

async function apiMarcarNotificacionLeida(notificationId) {
  try {
    const token = obtenerToken();
    if (!token) return { success: false, error: 'No hay sesión' };

    const response = await fetch(`${API_BASE}/notifications/${notificationId}/read`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await response.json();
    if (response.ok) return { success: true, data };
    return { success: false, error: data.error || 'Error al marcar' };
  } catch (error) {
    return { success: false, error: 'Sin conexión' };
  }
}

/* ==========================================================================
   HEALTH CHECK
   ========================================================================== */

async function apiHealth() {
  try {
    const response = await fetch(`${API_BASE}/health`);
    return response.ok;
  } catch (error) {
    return false;
  }
}

/* ==========================================================================
   SINCRONIZACIÓN OFFLINE → ONLINE
   ========================================================================== */

async function procesarColaOffline() {
  const cola = leerColaOffline();
  if (!cola.length) return { procesadas: 0, pendientes: 0 };

  if (!navigator.onLine) return { procesadas: 0, pendientes: cola.length };

  const online = await apiHealth();
  if (!online) return { procesadas: 0, pendientes: cola.length };

  const pendientes = [];
  let procesadas = 0;

  for (const item of cola) {
    if (item.operacion === 'crear_solicitud') {
      const result = await apiCrearSolicitud(item.datos, false);
      if (result.success) {
        procesadas++;
      } else if (result.offline) {
        pendientes.push(item);
      }
      // Si fue error de validación del servidor, se descarta (no reintentar)
    }
  }

  guardarColaOffline(pendientes);
  return { procesadas, pendientes: pendientes.length };
}

/* Escuchar reconexión */
window.addEventListener('online', () => {
  console.log('[AMORA API] Conexión restablecida, procesando cola…');
  setTimeout(() => {
    procesarColaOffline().then(r => {
      if (r.procesadas > 0) {
        console.log(`[AMORA API] ${r.procesadas} solicitudes sincronizadas`);
      }
    }).catch(console.error);
  }, 800);
});

/* ==========================================================================
   EXPOSICIÓN GLOBAL
   ========================================================================== */

window.AMORA_API = {
  // Auth
  register: apiRegister,
  login: apiLogin,
  getPerfil: apiGetPerfil,
  logout: apiLogout,
  actualizarPerfil: apiActualizarPerfil,
  // Solicitudes
  crearSolicitud: apiCrearSolicitud,
  misSolicitudes: apiMisSolicitudes,
  cambiarEstadoSolicitud: apiCambiarEstadoSolicitud,
  todasSolicitudesAdmin: apiTodasSolicitudesAdmin,
  clientesAdmin: apiClientesAdmin,
  // Catálogo
  consultarServicios: apiConsultarServicios,
  crearServicio: apiCrearServicio,
  toggleServicio: apiToggleServicio,
  todosServiciosAdmin: apiTodosServiciosAdmin,
  // Notificaciones
  misNotificaciones: apiMisNotificaciones,
  marcarNotificacionLeida: apiMarcarNotificacionLeida,
  // Utilidades
  health: apiHealth,
  procesarColaOffline: procesarColaOffline,
  obtenerToken: obtenerToken,
  obtenerPerfilLocal: obtenerPerfilDesdeLocalStorage,
  guardarToken: guardarTokenEnLocalStorage,
  eliminarToken: eliminarTokenDeLocalStorage,
  API_BASE: API_BASE
};
