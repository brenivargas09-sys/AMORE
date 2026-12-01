/* ============================================================================
   AMORA STUDIO · Backend local (SQLite)
   ============================================================================
   Modo de desarrollo sin credenciales de Supabase. Implementa exactamente el
   mismo contrato de API que server.js (modo Supabase), usando node:sqlite.
   Los datos se guardan en backend/data/amora-local.db
   ============================================================================ */

require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET || 'amora-studio-local-secret';
const JWT_EXPIRA = '24h';

/* ============================================================================
   BASE DE DATOS
   ============================================================================ */

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(path.join(DATA_DIR, 'amora-local.db'));
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'client',
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS services (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT,
    price_range TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS requests (
    id TEXT PRIMARY KEY,
    client_profile_id TEXT NOT NULL,
    service_id TEXT,
    event_type TEXT NOT NULL,
    event_date TEXT NOT NULL,
    location TEXT,
    budget_range TEXT,
    details TEXT,
    status TEXT NOT NULL DEFAULT 'pendiente',
    admin_observations TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    accepted_at TEXT,
    finalized_at TEXT,
    FOREIGN KEY (client_profile_id) REFERENCES profiles(id),
    FOREIGN KEY (service_id) REFERENCES services(id)
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    recipient_profile_id TEXT NOT NULL,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT,
    is_read INTEGER NOT NULL DEFAULT 0,
    associated_request_id TEXT,
    data TEXT,
    created_at TEXT NOT NULL,
    read_at TEXT,
    FOREIGN KEY (recipient_profile_id) REFERENCES profiles(id)
  );

  CREATE INDEX IF NOT EXISTS idx_requests_client ON requests(client_profile_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON notifications(recipient_profile_id, created_at DESC);
`);

/* ============================================================================
   UTILIDADES
   ============================================================================ */

const ahora = () => new Date().toISOString();
const nuevoId = () => crypto.randomUUID();

function normalizarPerfil(fila) {
  if (!fila) return null;
  return {
    id: fila.id,
    email: fila.email,
    full_name: fila.full_name,
    role: fila.role,
    rol: fila.role,
    created_at: fila.created_at,
    updated_at: fila.updated_at
  };
}

function normalizarServicio(fila) {
  if (!fila) return null;
  return {
    id: fila.id,
    name: fila.name,
    description: fila.description,
    category: fila.category,
    price_range: fila.price_range,
    is_active: Boolean(fila.is_active),
    sort_order: fila.sort_order,
    created_at: fila.created_at,
    updated_at: fila.updated_at
  };
}

function normalizarSolicitud(fila) {
  if (!fila) return null;
  return {
    id: fila.id,
    client_profile_id: fila.client_profile_id,
    service_id: fila.service_id,
    status: fila.status,
    event_type: fila.event_type,
    event_date: fila.event_date,
    location: fila.location,
    budget_range: fila.budget_range,
    details: fila.details,
    admin_observations: fila.admin_observations,
    created_at: fila.created_at,
    updated_at: fila.updated_at,
    accepted_at: fila.accepted_at,
    finalized_at: fila.finalized_at,
    service_name: fila.service_name || null,
    servicio_nombre: fila.service_name || null,
    cliente_nombre: fila.cliente_nombre || null,
    cliente_email: fila.cliente_email || null
  };
}

function normalizarNotificacion(fila) {
  if (!fila) return null;
  return {
    id: fila.id,
    type: fila.type,
    title: fila.title,
    body: fila.body,
    is_read: Boolean(fila.is_read),
    associated_request_id: fila.associated_request_id,
    created_at: fila.created_at,
    read_at: fila.read_at,
    solicitud_estado: fila.solicitud_estado || null,
    event_type: fila.event_type || null
  };
}

function crearToken(perfil) {
  return jwt.sign(
    {
      sub: perfil.id,
      email: perfil.email,
      rol: perfil.role
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRA }
  );
}

/* ============================================================================
   SEMILLAS: ADMIN + CATÁLOGO
   ============================================================================ */

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@amora.studio').toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';

function sembrarAdmin() {
  if (!ADMIN_PASSWORD) {
    console.warn('[AMORA] ADMIN_PASSWORD no definida en .env: se omite la creación del administrador por defecto.');
    return;
  }
  const existente = db.prepare('SELECT id FROM profiles WHERE lower(email) = ?').get(ADMIN_EMAIL);
  if (existente) return;

  const id = nuevoId();
  const fecha = ahora();
  db.prepare(
    `INSERT INTO profiles (id, email, full_name, role, password_hash, created_at, updated_at)
     VALUES (?, ?, ?, 'admin', ?, ?, ?)`
  ).run(id, ADMIN_EMAIL, 'Administración AMORA STUDIO', bcrypt.hashSync(ADMIN_PASSWORD, 10), fecha, fecha);

  console.log('============================================================');
  console.log('👤 Administrador local creado');
  console.log(`   Correo:    ${ADMIN_EMAIL}`);
  console.log(`   Contraseña: ${ADMIN_PASSWORD}`);
  console.log('   Cambia estas credenciales en backend/.env');
  console.log('============================================================');
}

function sembrarServicios() {
  const total = db.prepare('SELECT COUNT(*) AS n FROM services').get().n;
  if (total > 0) return;

  const servicios = [
    ['Planeación integral', 'Coordinación completa de tu boda: proveedores, cronograma y ejecución del día.', 'produccion', 'Cotización personalizada', 1],
    ['Diseño y decoración', 'Concepto visual, paleta de color, montaje de ceremonia y recepción.', 'diseno', 'Cotización personalizada', 2],
    ['Foto y video', 'Cobertura profesional de ceremonia, recepción y sesión de pareja.', 'foto-video', 'Cotización personalizada', 3],
    ['Invitaciones digitales', 'Invitación web personalizada con confirmación de asistencia y música.', 'invitaciones', 'Desde $2,900', 4],
    ['Álbum de recuerdos digital', 'Galería privada para reunir fotos, mensajes y momentos de tus invitados.', 'recuerdos', 'Desde $1,900', 5]
  ];

  const insertar = db.prepare(
    `INSERT INTO services (id, name, description, category, price_range, is_active, sort_order, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)`
  );

  const fecha = ahora();
  for (const [nombre, descripcion, categoria, precio, orden] of servicios) {
    insertar.run(nuevoId(), nombre, descripcion, categoria, precio, orden, fecha, fecha);
  }
}

sembrarAdmin();
sembrarServicios();

/* ============================================================================
   MIDDLEWARES
   ============================================================================ */

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

const origenesPermitidos = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origen) => origen.trim())
  .filter(Boolean);

function origenPermitido(origen) {
  if (!origen) return true; // curl, Postman, apps nativas
  if (origenesPermitidos.includes(origen)) return true;
  if (origen === 'null') return true; // file:// en pruebas locales
  // Cualquier localhost / 127.0.0.1 en desarrollo
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origen);
}

app.use(cors({
  origin(origin, callback) {
    if (origenPermitido(origin)) return callback(null, true);
    return callback(new Error('Origen no permitido por CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']
}));

app.use(express.json({ limit: '32kb' }));

function autenticarToken(req, res, next) {
  const autorizacion = req.headers['authorization'];
  if (!autorizacion) {
    return res.status(401).json({ error: 'Token no proporcionado' });
  }

  const token = autorizacion.startsWith('Bearer ')
    ? autorizacion.substring(7)
    : autorizacion;

  jwt.verify(token, JWT_SECRET, (err, payload) => {
    if (err) {
      return res.status(403).json({ error: 'Token inválido o expirado' });
    }
    req.usuario = {
      id: payload.sub,
      rol: payload.rol,
      email: payload.email
    };
    next();
  });
}

function autorizarAdmin(req, res, next) {
  if (req.usuario?.rol !== 'admin') {
    return res.status(403).json({ error: 'Acceso denegado: se requieren permisos de administrador' });
  }
  next();
}

function notificar(recipientId, type, title, body, requestId) {
  db.prepare(
    `INSERT INTO notifications (id, recipient_profile_id, type, title, body, is_read, associated_request_id, data, created_at)
     VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)`
  ).run(
    nuevoId(), recipientId, type, title, body || null,
    requestId || null,
    JSON.stringify({ request_id: requestId || null }),
    ahora()
  );
}

/* ============================================================================
   AUTENTICACIÓN
   ============================================================================ */

app.post('/api/auth/signup', async (req, res) => {
  try {
    const { email, password, full_name } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ error: 'Correo y contraseña son requeridos' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) {
      return res.status(400).json({ error: 'El correo no tiene un formato válido' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
    }

    const correo = String(email).trim().toLowerCase();
    const existente = db.prepare('SELECT id FROM profiles WHERE lower(email) = ?').get(correo);
    if (existente) {
      return res.status(400).json({ error: 'Ya existe una cuenta con este correo' });
    }

    const id = nuevoId();
    const fecha = ahora();
    const nombre = String(full_name || '').trim() || 'Usuario AMORA STUDIO';
    const hash = await bcrypt.hash(String(password), 10);

    db.prepare(
      `INSERT INTO profiles (id, email, full_name, role, password_hash, created_at, updated_at)
       VALUES (?, ?, ?, 'client', ?, ?, ?)`
    ).run(id, correo, nombre, hash, fecha, fecha);

    const perfil = db.prepare('SELECT * FROM profiles WHERE id = ?').get(id);
    const token = crearToken(perfil);

    notificar(
      id,
      'bienvenida',
      '¡Bienvenido a AMORA STUDIO!',
      'Tu cuenta fue creada correctamente. Ya puedes enviar solicitudes de cotización y consultar su estado.',
      null
    );

    res.status(201).json({
      message: 'Usuario registrado exitosamente',
      user: normalizarPerfil(perfil),
      token,
      rol: 'client'
    });
  } catch (error) {
    console.error('Error en signup:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ error: 'Correo y contraseña son requeridos' });
    }

    const perfil = db.prepare('SELECT * FROM profiles WHERE lower(email) = ?').get(String(email).trim().toLowerCase());
    if (!perfil) {
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    const coincide = await bcrypt.compare(String(password), perfil.password_hash);
    if (!coincide) {
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    const token = crearToken(perfil);

    res.json({
      message: 'Inicio de sesión exitoso',
      user: normalizarPerfil(perfil),
      token
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.get('/api/auth/me', autenticarToken, (req, res) => {
  const perfil = db.prepare('SELECT * FROM profiles WHERE id = ?').get(req.usuario.id);
  if (!perfil) {
    return res.status(404).json({ error: 'Perfil no encontrado' });
  }
  res.json({ user: normalizarPerfil(perfil) });
});

app.post('/api/auth/logout', autenticarToken, (req, res) => {
  res.json({ message: 'Sesión cerrada exitosamente' });
});

/* ============================================================================
   PERFIL
   ============================================================================ */

app.get('/api/profile', autenticarToken, (req, res) => {
  const perfil = db.prepare('SELECT * FROM profiles WHERE id = ?').get(req.usuario.id);
  if (!perfil) {
    return res.status(404).json({ error: 'Perfil no encontrado' });
  }
  res.json({ profile: normalizarPerfil(perfil) });
});

app.put('/api/profile', autenticarToken, (req, res) => {
  try {
    const { full_name } = req.body || {};
    if (!full_name || !String(full_name).trim()) {
      return res.status(400).json({ error: 'El nombre es requerido' });
    }

    const fecha = ahora();
    const resultado = db.prepare(
      'UPDATE profiles SET full_name = ?, updated_at = ? WHERE id = ?'
    ).run(String(full_name).trim(), fecha, req.usuario.id);

    if (!resultado.changes) {
      return res.status(404).json({ error: 'Perfil no encontrado' });
    }

    const perfil = db.prepare('SELECT * FROM profiles WHERE id = ?').get(req.usuario.id);
    res.json({ profile: normalizarPerfil(perfil), message: 'Perfil actualizado exitosamente' });
  } catch (error) {
    console.error('Error actualizando perfil:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/* ============================================================================
   SOLICITUDES
   ============================================================================ */

app.post('/api/requests', autenticarToken, (req, res) => {
  try {
    const { service_id, event_type, event_date, location, budget_range, details } = req.body || {};

    if (!event_type || !event_date) {
      return res.status(400).json({ error: 'Datos requeridos: event_type, event_date' });
    }

    if (service_id) {
      const servicio = db.prepare('SELECT id FROM services WHERE id = ?').get(service_id);
      if (!servicio) {
        return res.status(400).json({ error: 'El servicio seleccionado no existe' });
      }
    }

    const id = nuevoId();
    const fecha = ahora();

    db.prepare(
      `INSERT INTO requests (
        id, client_profile_id, service_id, event_type, event_date, location,
        budget_range, details, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pendiente', ?, ?)`
    ).run(
      id, req.usuario.id, service_id || null, String(event_type), String(event_date),
      location || null, budget_range || null, details || null, fecha, fecha
    );

    const fila = db.prepare(
      `SELECT r.*, s.name AS service_name
       FROM requests r LEFT JOIN services s ON r.service_id = s.id
       WHERE r.id = ?`
    ).get(id);

    const solicitud = normalizarSolicitud(fila);

    notificar(
      req.usuario.id,
      'solicitud_creada',
      'Solicitud recibida',
      `Recibimos tu solicitud para ${solicitud.event_type}. Te contactaremos pronto con una propuesta.`,
      id
    );

    const admins = db.prepare("SELECT id FROM profiles WHERE role = 'admin'").all();
    for (const admin of admins) {
      notificar(
        admin.id,
        'nueva_solicitud',
        'Nueva solicitud de cotización',
        `${req.usuario.email} envió una solicitud para ${solicitud.event_type}.`,
        id
      );
    }

    res.status(201).json({
      message: 'Solicitud de cotización creada exitosamente',
      request: solicitud
    });
  } catch (error) {
    console.error('Error creando solicitud:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.get('/api/requests', autenticarToken, (req, res) => {
  try {
    const filas = db.prepare(
      `SELECT r.*, s.name AS service_name
       FROM requests r LEFT JOIN services s ON r.service_id = s.id
       WHERE r.client_profile_id = ?
       ORDER BY r.created_at DESC`
    ).all(req.usuario.id);

    const solicitudes = filas.map(normalizarSolicitud);
    res.json({ solicitudes, count: solicitudes.length });
  } catch (error) {
    console.error('Error consultando solicitudes:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.get('/api/requests/admin', autenticarToken, autorizarAdmin, (req, res) => {
  try {
    const filas = db.prepare(
      `SELECT r.*, s.name AS service_name, p.full_name AS cliente_nombre, p.email AS cliente_email
       FROM requests r
       JOIN profiles p ON r.client_profile_id = p.id
       LEFT JOIN services s ON r.service_id = s.id
       ORDER BY r.created_at DESC`
    ).all();

    const solicitudes = filas.map(normalizarSolicitud);
    res.json({ solicitudes, count: solicitudes.length });
  } catch (error) {
    console.error('Error consultando solicitudes admin:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.get('/api/clientes', autenticarToken, autorizarAdmin, (req, res) => {
  try {
    const filas = db.prepare(
      `SELECT p.id, p.full_name, p.email, p.created_at,
              COUNT(r.id) AS total_solicitudes,
              MAX(r.created_at) AS ultima_solicitud
       FROM profiles p
       LEFT JOIN requests r ON r.client_profile_id = p.id
       WHERE p.role = 'client'
       GROUP BY p.id
       ORDER BY p.created_at DESC`
    ).all();

    res.json({ clientes: filas, count: filas.length });
  } catch (error) {
    console.error('Error consultando clientes:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.patch('/api/requests/:id/state', autenticarToken, (req, res) => {
  try {
    const { id } = req.params;
    const { nuevo_estado, observaciones_admin } = req.body || {};
    const estadosValidos = ['pendiente', 'aceptada', 'rechazada', 'finalizada'];

    if (!nuevo_estado || !estadosValidos.includes(String(nuevo_estado))) {
      return res.status(400).json({ error: 'Estado inválido. Usa: pendiente, aceptada, rechazada o finalizada' });
    }

    const fila = db.prepare(
      `SELECT r.*, s.name AS service_name, p.email AS cliente_email, p.full_name AS cliente_nombre
       FROM requests r
       JOIN profiles p ON r.client_profile_id = p.id
       LEFT JOIN services s ON r.service_id = s.id
       WHERE r.id = ?`
    ).get(id);

    if (!fila) {
      return res.status(404).json({ error: 'Solicitud no encontrada' });
    }

    if (fila.client_profile_id !== req.usuario.id && req.usuario.rol !== 'admin') {
      return res.status(403).json({ error: 'No tienes permiso para modificar esta solicitud' });
    }

    const fecha = ahora();
    const aceptadaEn = nuevo_estado === 'aceptada' ? fecha : fila.accepted_at;
    const finalizadaEn = nuevo_estado === 'finalizada' ? fecha : fila.finalized_at;

    db.prepare(
      `UPDATE requests
       SET status = ?, admin_observations = ?, updated_at = ?, accepted_at = ?, finalized_at = ?
       WHERE id = ?`
    ).run(
      String(nuevo_estado),
      observaciones_admin !== undefined && observaciones_admin !== null ? String(observaciones_admin) : fila.admin_observations,
      fecha,
      aceptadaEn,
      finalizadaEn,
      id
    );

    const titulos = {
      pendiente: 'Solicitud actualizada',
      aceptada: '¡Tu solicitud fue aceptada!',
      rechazada: 'Solicitud rechazada',
      finalizada: 'Solicitud finalizada'
    };
    const cuerpos = {
      pendiente: 'Tu solicitud volvió a estado pendiente de revisión.',
      aceptada: 'Tu solicitud fue aceptada. Nos pondremos en contacto para continuar con los detalles.',
      rechazada: 'Tu solicitud no pudo ser aceptada en esta ocasión.',
      finalizada: 'Tu solicitud fue marcada como finalizada. ¡Gracias por confiar en AMORA STUDIO!'
    };

    const observacion = observaciones_admin ? ` Observaciones: ${observaciones_admin}` : '';
    notificar(
      fila.client_profile_id,
      'cambio_estado',
      titulos[nuevo_estado],
      cuerpos[nuevo_estado] + observacion,
      id
    );

    const actualizada = db.prepare(
      `SELECT r.*, s.name AS service_name, p.full_name AS cliente_nombre, p.email AS cliente_email
       FROM requests r
       JOIN profiles p ON r.client_profile_id = p.id
       LEFT JOIN services s ON r.service_id = s.id
       WHERE r.id = ?`
    ).get(id);

    res.json({
      message: 'Estado de solicitud actualizado exitosamente',
      request: normalizarSolicitud(actualizada)
    });
  } catch (error) {
    console.error('Error cambiando estado de solicitud:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/* ============================================================================
   CATÁLOGO
   ============================================================================ */

app.get('/api/services', (req, res) => {
  try {
    const filas = db.prepare(
      'SELECT * FROM services WHERE is_active = 1 ORDER BY sort_order, name'
    ).all();
    const servicios = filas.map(normalizarServicio);
    res.json({ servicios, count: servicios.length });
  } catch (error) {
    console.error('Error consultando servicios:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.get('/api/services/todos', autenticarToken, autorizarAdmin, (req, res) => {
  try {
    const filas = db.prepare('SELECT * FROM services ORDER BY sort_order, name').all();
    const servicios = filas.map(normalizarServicio);
    res.json({ servicios, count: servicios.length });
  } catch (error) {
    console.error('Error consultando todos los servicios:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.post('/api/services', autenticarToken, autorizarAdmin, (req, res) => {
  try {
    const { name, description, category, price_range } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'El nombre del servicio es requerido' });
    }

    const id = nuevoId();
    const fecha = ahora();
    const orden = db.prepare('SELECT COALESCE(MAX(sort_order), 0) + 1 AS n FROM services').get().n;

    db.prepare(
      `INSERT INTO services (id, name, description, category, price_range, is_active, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)`
    ).run(id, String(name).trim(), description || null, category || null, price_range || null, orden, fecha, fecha);

    const servicio = normalizarServicio(db.prepare('SELECT * FROM services WHERE id = ?').get(id));
    res.status(201).json({ message: 'Servicio creado exitosamente', servicio });
  } catch (error) {
    console.error('Error creando servicio:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.patch('/api/services/:id', autenticarToken, autorizarAdmin, (req, res) => {
  try {
    const { id } = req.params;
    const fila = db.prepare('SELECT * FROM services WHERE id = ?').get(id);
    if (!fila) {
      return res.status(404).json({ error: 'Servicio no encontrado' });
    }

    db.prepare('UPDATE services SET is_active = ?, updated_at = ? WHERE id = ?')
      .run(fila.is_active ? 0 : 1, ahora(), id);

    const servicio = normalizarServicio(db.prepare('SELECT * FROM services WHERE id = ?').get(id));
    res.json({
      message: `Servicio ${servicio.is_active ? 'activado' : 'desactivado'} exitosamente`,
      servicio
    });
  } catch (error) {
    console.error('Error actualizando servicio:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/* ============================================================================
   NOTIFICACIONES
   ============================================================================ */

app.get('/api/notifications', autenticarToken, (req, res) => {
  try {
    const filas = db.prepare(
      `SELECT n.*, r.status AS solicitud_estado, r.event_type
       FROM notifications n
       LEFT JOIN requests r ON n.associated_request_id = r.id
       WHERE n.recipient_profile_id = ?
       ORDER BY n.created_at DESC`
    ).all(req.usuario.id);

    const notificaciones = filas.map(normalizarNotificacion);
    res.json({ notificaciones, count: notificaciones.length });
  } catch (error) {
    console.error('Error consultando notificaciones:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.patch('/api/notifications/:id/read', autenticarToken, (req, res) => {
  try {
    const { id } = req.params;
    const resultado = db.prepare(
      'UPDATE notifications SET is_read = 1, read_at = ? WHERE id = ? AND recipient_profile_id = ?'
    ).run(ahora(), id, req.usuario.id);

    if (!resultado.changes) {
      return res.status(404).json({ error: 'Notificación no encontrada o no pertenece al usuario' });
    }

    const fila = db.prepare('SELECT * FROM notifications WHERE id = ?').get(id);
    res.json({ message: 'Notificación marcada como leída', notificacion: normalizarNotificacion(fila) });
  } catch (error) {
    console.error('Error marcando notificación:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/* ============================================================================
   HEALTH + 404
   ============================================================================ */

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    mode: 'local',
    timestamp: ahora(),
    service: 'amora-studio-backend',
    version: '1.0.0'
  });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

app.listen(PORT, () => {
  console.log('============================================================');
  console.log('🏢 AMORA STUDIO · Backend LOCAL (SQLite)');
  console.log('============================================================');
  console.log(`📍 Servidor corriendo en: http://localhost:${PORT}`);
  console.log(`📚 API Base: http://localhost:${PORT}/api`);
  console.log(`💾 Base de datos: ${path.join(DATA_DIR, 'amora-local.db')}`);
  console.log(`👤 Admin: ${ADMIN_EMAIL}`);
  console.log('============================================================');
});

function cerrar() {
  try { db.close(); } catch (_) {}
  process.exit(0);
}
process.on('SIGINT', cerrar);
process.on('SIGTERM', cerrar);
