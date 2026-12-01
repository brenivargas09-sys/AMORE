/* ============================================================================
   SERVIDOR NODE.JS + EXPRESS PARA AMORA STUDIO
   API REST conectada a Supabase PostgreSQL
   ============================================================================ */

require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createClient } = require('@supabase/supabase-js');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;

// ============================================================================
// CONFIGURACIÓN DEL SERVIDOR
// ============================================================================

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']
}));
app.use(express.json({ limit: '10kb' }));

// ============================================================================
// CONFIGURACIÓN DE SUPABASE
// ============================================================================

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY; // Usado solo en cliente
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY; // Usado en backend

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefresh: true,
    persistSession: false // Desactivado en backend, manejamos JWT manualmente
  }
});

// Cliente con service role: operaciones de perfiles y tablas protegidas por RLS.
const supabaseAdmin = supabaseServiceKey
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    })
  : supabase;

// Conexión directa a PostgreSQL para operaciones que requieren service role
const pgPool = new Pool({
  connectionString: process.env.DATABASE_URL || undefined,
  ssl: /supabase\.(co|com)/.test(process.env.DATABASE_URL || '')
    ? { rejectUnauthorized: false }
    : undefined
});

// ============================================================================
// MIDDLEWARE DE AUTENTICACIÓN JWT
// ============================================================================

function autenticarToken(req, res, next) {
  const autorizacion = req.headers['authorization'];
  if (!autorizacion) {
    return res.status(401).json({ error: 'Token no proporcionado' });
  }

  const token = autorizacion.startsWith('Bearer ')
    ? autorizacion.substring(7)
    : autorizacion;

  jwt.verify(token, process.env.JWT_SECRET || 'amora-studio-secret-key', (err, payload) => {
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

// ============================================================================
// RUTAS DE AUTENTICACIÓN
// ============================================================================

// POST /api/auth/signup - Registro de nuevo usuario
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { email, password, full_name } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Correo y contraseña son requeridos' });
    }

    // 1. Registrar usuario en Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: full_name || 'Usuario AMORA STUDIO'
        }
      }
    });

    if (authError) {
      return res.status(400).json({ error: authError.message });
    }

    if (!authData.user) {
      return res.status(400).json({ error: 'Error al crear el usuario en auth' });
    }

    // 2. Crear/actualizar el perfil con service role (evita depender de triggers)
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .upsert({
        id: authData.user.id,
        email: authData.user.email,
        full_name: full_name || 'Usuario AMORA STUDIO',
        role: 'client'
      }, { onConflict: 'id' });

    if (profileError) {
      console.error('Error creando perfil:', profileError);
      // No retornamos error aquí porque el usuario ya fue creado en auth
    }

    // 3. Generar token JWT personalizado
    const jwtPayload = {
      sub: authData.user.id,
      email: authData.user.email,
      rol: 'client', // Rol por defecto para nuevos usuarios
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60) // 24 horas
    };

    const token = jwt.sign(jwtPayload, process.env.JWT_SECRET || 'amora-studio-secret-key');

    res.status(201).json({
      message: 'Usuario registrado exitosamente',
      user: {
        id: authData.user.id,
        email: authData.user.email,
        full_name: full_name
      },
      token,
      rol: 'client'
    });

  } catch (error) {
    console.error('Error en signup:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// POST /api/auth/login - Inicio de sesión
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Correo y contraseña son requeridos' });
    }

    // 1. Verificar credenciales con Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (authError) {
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    if (!authData.user) {
      return res.status(401).json({ error: 'Usuario no encontrado' });
    }

    // 2. Generar token JWT personalizado con rol
    // Nota: En producción, verificaríamos el rol en la base de datos profiles
    const { data: profileData } = await supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', authData.user.id)
      .single();

    const rol = profileData?.role || 'client';

    const jwtPayload = {
      sub: authData.user.id,
      email: authData.user.email,
      rol: rol,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60)
    };

    const token = jwt.sign(jwtPayload, process.env.JWT_SECRET || 'amora-studio-secret-key');

    res.json({
      message: 'Inicio de sesión exitoso',
      user: {
        id: authData.user.id,
        email: authData.user.email,
        rol: rol
      },
      token
    });

  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// GET /api/auth/me - Consultar usuario autenticado
app.get('/api/auth/me', autenticarToken, async (req, res) => {
  try {
    const { data: profileData } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', req.usuario.id)
      .single();

    if (!profileData) {
      return res.status(404).json({ error: 'Perfil no encontrado' });
    }

    res.json({
      user: {
        id: profileData.id,
        full_name: profileData.full_name,
        email: profileData.email,
        role: profileData.role
      }
    });
  } catch (error) {
    console.error('Error obteniendo perfil:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// POST /api/auth/logout - Cerrar sesión
app.post('/api/auth/logout', autenticarToken, (req, res) => {
  supabase.auth.signOut().then(() => {
    res.json({ message: 'Sesión cerrada exitosamente' });
  }).catch((error) => {
    res.status(500).json({ error: error.message });
  });
});

// ============================================================================
// RUTAS DE PERFIL
// ============================================================================

// GET /api/profile - Consultar perfil (usando autenticación)
app.get('/api/profile', autenticarToken, async (req, res) => {
  try {
    const { data: profileData } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', req.usuario.id)
      .single();

    if (!profileData) {
      return res.status(404).json({ error: 'Perfil no encontrado' });
    }

    res.json({ profile: profileData });
  } catch (error) {
    console.error('Error consultando perfil:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// PUT /api/profile - Actualizar perfil
app.put('/api/profile', autenticarToken, async (req, res) => {
  try {
    const { full_name } = req.body;

    if (!full_name) {
      return res.status(400).json({ error: 'El nombre es requerido' });
    }

    const { data: profileData } = await supabaseAdmin
      .from('profiles')
      .update({ full_name, updated_at: new Date().toISOString() })
      .eq('id', req.usuario.id)
      .select()
      .single();

    if (!profileData) {
      return res.status(404).json({ error: 'Perfil no encontrado' });
    }

    res.json({ profile: profileData, message: 'Perfil actualizado exitosamente' });
  } catch (error) {
    console.error('Error actualizando perfil:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// ============================================================================
// RUTAS DE SOLICITUDES (Solicitudes de cotización)
// ============================================================================

// POST /api/requests - Crear una nueva solicitud
app.post('/api/requests', autenticarToken, async (req, res) => {
  try {
    const {
      service_id,
      event_type,
      event_date,
      location,
      budget_range,
      details
    } = req.body;

    if (!event_type || !event_date) {
      return res.status(400).json({ error: 'Datos requeridos: event_type, event_date' });
    }

    // 1. Crear la solicitud directamente (service_id es opcional)
    const { data: requestData, error: requestError } = await pgPool.query(
      `INSERT INTO public.requests (
        client_profile_id,
        service_id,
        event_type,
        event_date,
        location,
        budget_range,
        details,
        status,
        created_at,
        updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, 'pendiente',
        timezone('utc', now()), timezone('utc', now())
      )
      RETURNING *`,
      [
        req.usuario.id,
        service_id || null,
        event_type,
        event_date,
        location || null,
        budget_range || null,
        details || null
      ]
    );

    if (requestError) {
      console.error('Error creando solicitud:', requestError);
      return res.status(500).json({ error: 'Error al crear solicitud' });
    }

    const nuevaSolicitud = requestData[0];

    // 2. Insertar notificación personalizada
    await pgPool.query(
      `INSERT INTO public.notifications (
        recipient_profile_id,
        type,
        title,
        body,
        data
      ) VALUES (
        $1,
        'solicitud_creada',
        'Nueva solicitud de cotización',
        'Has creado una nueva solicitud de cotización para AMORA STUDIO. Puedes consultar el estado en tu panel.',
        $2
      )`,
      [req.usuario.id, JSON.stringify({
        request_id: nuevaSolicitud.id,
        state: 'pendiente'
      })]
    );

    res.status(201).json({
      message: 'Solicitud de cotización creada exitosamente',
      request: {
        id: nuevaSolicitud.id,
        status: 'pendiente',
        event_type: nuevaSolicitud.event_type,
        event_date: nuevaSolicitud.event_date,
        location: nuevaSolicitud.location,
        budget_range: nuevaSolicitud.budget_range,
        details: nuevaSolicitud.details,
        client_profile_id: nuevaSolicitud.client_profile_id,
        created_at: nuevaSolicitud.created_at
      }
    });

  } catch (error) {
    console.error('Error en creación de solicitud:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// GET /api/requests - Consultar solicitudes propias
app.get('/api/requests', autenticarToken, async (req, res) => {
  try {
    const { data: requestsData, error: requestsError } = await pgPool.query(
      `SELECT
        r.*,
        s.name AS service_name
      FROM public.requests r
      LEFT JOIN public.services s ON r.service_id = s.id
      WHERE r.client_profile_id = $1
      ORDER BY r.created_at DESC`,
      [req.usuario.id]
    );

    if (requestsError) {
      console.error('Error consultando solicitudes:', requestsError);
      return res.status(500).json({ error: 'Error al consultar solicitudes' });
    }

    res.json({
      solicitudes: requestsData || [],
      count: (requestsData || []).length
    });
  } catch (error) {
    console.error('Error en consultar solicitudes:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// GET /api/requests/admin - Consultar todas las solicitudes (admin)
app.get('/api/requests/admin', autenticarToken, autorizarAdmin, async (req, res) => {
  try {
    const { data: requestsData, error: requestsError } = await pgPool.query(
      `SELECT 
        r.id,
        r.status,
        r.event_type,
        r.event_date,
        r.location,
        r.budget_range,
        r.details,
        r.admin_observations,
        r.created_at,
        r.accepted_at,
        r.finalized_at,
        p.full_name AS cliente_nombre,
        p.email AS cliente_email,
        s.name AS servicio_nombre
      FROM public.requests r
      JOIN public.profiles p ON r.client_profile_id = p.id
      LEFT JOIN public.services s ON r.service_id = s.id
      ORDER BY r.created_at DESC`
    );

    if (requestsError) {
      console.error('Error consultando solicitudes admin:', requestsError);
      return res.status(500).json({ error: 'Error al consultar solicitudes' });
    }

    res.json({
      solicitudes: requestsData || [],
      count: (requestsData || []).length
    });
  } catch (error) {
    console.error('Error en consultar solicitudes admin:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// GET /api/clientes - Directorio de clientes (admin)
app.get('/api/clientes', autenticarToken, autorizarAdmin, async (req, res) => {
  try {
    const { data: clientesData, error: clientesError } = await pgPool.query(
      `SELECT
        p.id,
        p.full_name,
        p.email,
        p.created_at,
        COUNT(r.id)::int AS total_solicitudes,
        MAX(r.created_at) AS ultima_solicitud
      FROM public.profiles p
      LEFT JOIN public.requests r ON r.client_profile_id = p.id
      WHERE p.role = 'client'
      GROUP BY p.id
      ORDER BY p.created_at DESC`
    );

    if (clientesError) {
      console.error('Error consultando clientes:', clientesError);
      return res.status(500).json({ error: 'Error al consultar clientes' });
    }

    res.json({
      clientes: clientesData || [],
      count: (clientesData || []).length
    });
  } catch (error) {
    console.error('Error consultando clientes:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// PATCH /api/requests/:id/state - Cambiar estado de solicitud
app.patch('/api/requests/:id/state', autenticarToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { nuevo_estado, observaciones_admin } = req.body;

    const estadosValidos = ['pendiente', 'aceptada', 'rechazada', 'finalizada'];
    if (!nuevo_estado || !estadosValidos.includes(String(nuevo_estado))) {
      return res.status(400).json({ error: 'Estado inválido. Usa: pendiente, aceptada, rechazada o finalizada' });
    }

    // Verificar que la solicitud existe y obtener cliente_id
    const { data: requestData, error: requestError } = await pgPool.query(
      'SELECT client_profile_id FROM public.requests WHERE id = $1',
      [id]
    );

    if (requestError || !requestData || requestData.length === 0) {
      return res.status(404).json({ error: 'Solicitud no encontrada' });
    }

    const clienteId = requestData[0].client_profile_id;

    // Verificar permisos: cliente solo puede actualizar sus propias, admin puede todas
    if (clienteId !== req.usuario.id && req.usuario.rol !== 'admin') {
      return res.status(403).json({ error: 'No tienes permiso para modificar esta solicitud' });
    }

    // Actualizar estado directamente (sin depender de funciones RPC)
    const { data: updateData, error: updateError } = await pgPool.query(
      `UPDATE public.requests
       SET status = $2,
           admin_observations = COALESCE($3, admin_observations),
           updated_at = timezone('utc', now()),
           accepted_at = CASE WHEN $2 = 'aceptada' THEN timezone('utc', now()) ELSE accepted_at END,
           finalized_at = CASE WHEN $2 = 'finalizada' THEN timezone('utc', now()) ELSE finalized_at END
       WHERE id = $1
       RETURNING *`,
      [id, nuevo_estado, observaciones_admin || null]
    );

    if (updateError) {
      console.error('Error actualizando estado:', updateError);
      return res.status(500).json({ error: 'Error al actualizar el estado' });
    }

    // Notificar al cliente sobre el cambio de estado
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

    try {
      await pgPool.query(
        `INSERT INTO public.notifications (
          recipient_profile_id,
          type,
          title,
          body,
          data
        ) VALUES ($1, 'cambio_estado', $2, $3, $4)`,
        [
          clienteId,
          titulos[nuevo_estado] || 'Solicitud actualizada',
          (cuerpos[nuevo_estado] || 'Tu solicitud fue actualizada.') +
            (observaciones_admin ? ` Observaciones: ${observaciones_admin}` : ''),
          JSON.stringify({ request_id: id, state: nuevo_estado })
        ]
      );
    } catch (notificationError) {
      console.error('Error creando notificación de estado:', notificationError);
      // No se interrumpe la respuesta: el estado ya se actualizó.
    }

    res.json({
      message: 'Estado de solicitud actualizado exitosamente',
      request: {
        id: id,
        status: nuevo_estado,
        observations: observaciones_admin || null,
        updated_at: updateData?.[0]?.updated_at
      }
    });

  } catch (error) {
    console.error('Error cambiando estado de solicitud:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// ============================================================================
// RUTAS DEL CATÁLOGO DE SERVICIOS
// ============================================================================

// GET /api/services - Consultar todos los servicios activos
app.get('/api/services', async (req, res) => {
  try {
    const { data: servicesData, error: servicesError } = await pgPool.query(
      'SELECT * FROM public.services WHERE is_active = TRUE ORDER BY sort_order, name'
    );

    if (servicesError) {
      console.error('Error consultando servicios:', servicesError);
      return res.status(500).json({ error: 'Error al consultar servicios' });
    }

    res.json({
      servicios: servicesData || [],
      count: (servicesData || []).length
    });
  } catch (error) {
    console.error('Error en consultar servicios:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// GET /api/services/todos - Consultar todos los servicios (incluidos inactivos para admin)
app.get('/api/services/todos', autenticarToken, autorizarAdmin, async (req, res) => {
  try {
    const { data: servicesData, error: servicesError } = await pgPool.query(
      'SELECT * FROM public.services ORDER BY sort_order, name'
    );

    if (servicesError) {
      console.error('Error consultando todos los servicios:', servicesError);
      return res.status(500).json({ error: 'Error al consultar servicios' });
    }

    res.json({
      servicios: servicesData || [],
      count: (servicesData || []).length
    });
  } catch (error) {
    console.error('Error en consultar todos los servicios:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// POST /api/services - Crear nuevo servicio (admin)
app.post('/api/services', autenticarToken, autorizarAdmin, async (req, res) => {
  try {
    const { name, description, category, price_range } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'El nombre del servicio es requerido' });
    }

    const { data: serviceData, error: serviceError } = await pgPool.query(
      `INSERT INTO public.services (name, description, category, price_range, is_active, sort_order)
       VALUES ($1, $2, $3, $4, TRUE, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM public.services))
       RETURNING *`,
      [name, description || null, category || null, price_range || null]
    );

    if (serviceError) {
      console.error('Error creando servicio:', serviceError);
      return res.status(500).json({ error: 'Error al crear servicio' });
    }

    res.status(201).json({
      message: 'Servicio creado exitosamente',
      servicio: serviceData[0]
    });
  } catch (error) {
    console.error('Error en creación de servicio:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// PATCH /api/services/:id - Toggle activo/inactivo (admin)
app.patch('/api/services/:id', autenticarToken, autorizarAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const { data: serviceData, error: serviceError } = await pgPool.query(
      `UPDATE public.services 
       SET is_active = NOT is_active, updated_at = timezone('utc', now())
       WHERE id = $1
       RETURNING *`,
      [id]
    );

    if (serviceError) {
      console.error('Error actualizando servicio:', serviceError);
      return res.status(500).json({ error: 'Error al actualizar servicio' });
    }

    if (!serviceData || serviceData.length === 0) {
      return res.status(404).json({ error: 'Servicio no encontrado' });
    }

    res.json({
      message: `Servicio ${serviceData[0].is_active ? 'activado' : 'desactivado'} exitosamente`,
      servicio: serviceData[0]
    });
  } catch (error) {
    console.error('Error en toggle servicio:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// ============================================================================
// RUTAS DE NOTIFICACIONES
// ============================================================================

// GET /api/notifications - Consultar notificaciones del usuario
app.get('/api/notifications', autenticarToken, async (req, res) => {
  try {
    const { data: notificationsData, error: notificationsError } = await pgPool.query(
      `SELECT 
        n.id,
        n.type,
        n.title,
        n.body,
        n.is_read,
        n.created_at,
        n.read_at,
        r.status AS solicitud_estado,
        r.event_type
      FROM public.notifications n
      LEFT JOIN public.requests r ON n.associated_request_id = r.id
      WHERE n.recipient_profile_id = $1
      ORDER BY n.created_at DESC`,
      [req.usuario.id]
    );

    if (notificationsError) {
      console.error('Error consultando notificaciones:', notificationsError);
      return res.status(500).json({ error: 'Error al consultar notificaciones' });
    }

    res.json({
      notificaciones: notificationsData || [],
      count: (notificationsData || []).length
    });
  } catch (error) {
    console.error('Error en consultar notificaciones:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// PATCH /api/notifications/:id/read - Marcar notificación como leída
app.patch('/api/notifications/:id/read', autenticarToken, async (req, res) => {
  try {
    const { id } = req.params;

    const { data: notificationData, error: notificationError } = await pgPool.query(
      `UPDATE public.notifications 
       SET is_read = TRUE, read_at = timezone('utc', now())
       WHERE id = $1 AND recipient_profile_id = $2
       RETURNING *`,
      [id, req.usuario.id]
    );

    if (notificationError) {
      console.error('Error marcando notificación como leída:', notificationError);
      return res.status(500).json({ error: 'Error al marcar notificación' });
    }

    if (!notificationData || notificationData.length === 0) {
      return res.status(404).json({ error: 'Notificación no encontrada o no pertenece al usuario' });
    }

    res.json({
      message: 'Notificación marcada como leída',
      notificacion: notificationData[0]
    });
  } catch (error) {
    console.error('Error marcando notificación:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// ============================================================================
// RUTA: Health check
// ============================================================================

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'amora-studio-backend',
    version: '1.0.0'
  });
});

// ============================================================================
// Manejador de rutas 404
// ============================================================================

app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// ============================================================================
// Inicio del servidor
// ============================================================================

app.listen(PORT, () => {
  console.log('============================================================');
  console.log('🏢 AMORA STUDIO - Backend Node.js + Express');
  console.log('============================================================');
  console.log(`📍 Servidor corriendo en: http://localhost:${PORT}`);
  console.log(`🌐 Entorno: ${process.env.NODE_ENV || 'development'}`);
  console.log(`📚 API Base: http://localhost:${PORT}/api`);
  console.log('============================================================');
  console.log('   Endpoints disponibles:');
  console.log('   • /api/auth/signup    - Registro de usuario');
  console.log('   • /api/auth/login     - Inicio de sesión');
  console.log('   • /api/auth/me        - Usuario autenticado');
  console.log('   • /api/auth/logout    - Cerrar sesión');
  console.log('   • /api/profile        - Perfil de usuario');
  console.log('   • /api/requests       - Mis solicitudes');
  console.log('   • /api/requests/admin - Todas las solicitudes (admin)');
  console.log('   • /api/requests/:id/state - Cambiar estado (admin)');
  console.log('   • /api/services       - Catálogo de servicios');
  console.log('   • /api/services/:id   - Toggle activo/inactivo (admin)');
  console.log('   • /api/notifications  - Mis notificaciones');
  console.log('   • /api/health         - Health check');
  console.log('============================================================');
});

module.exports = app;