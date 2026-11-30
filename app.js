
/* ===================== ESTADO DE CONEXIÓN PWA ===================== */
(function configurarEstadoConexion() {
  const banda = document.getElementById('estadoConexion');
  const texto = document.getElementById('estadoConexionTexto');
  if (!banda || !texto) return;
  const actualizar = () => {
    const enLinea = navigator.onLine;
    banda.classList.toggle('sin-conexion', !enLinea);
    texto.textContent = enLinea
      ? 'En línea · tus cambios locales están disponibles'
      : 'Sin conexión · modo sin internet activo';
    banda.setAttribute('aria-label', texto.textContent);
  };
  window.addEventListener('online', actualizar);
  window.addEventListener('offline', actualizar);
  actualizar();
})();

/* ==========================================================================
   COLLAGE CASA DE BODAS - Lógica del estudio
   * Visitas en localStorage (sin base de datos)
   * Catálogo de servicios y paquetes del estudio
   * Álbumes por momentos, presentación automática y visor de fotografías
   * Libro de fechas con hora y avisos de cuenta regresiva por minutos
   * Muro de mensajes de invitados (publicación directa)
   * Generador de carta de invitación oficial
   * Galería de inspiración para bodas (sin compras ni pagos)
   * Cápsula del tiempo con apertura programada
   * Service Worker en segundo plano (la página funciona sin conexión)
   ========================================================================== */

const $ = (id) => document.getElementById(id);

const CLAVE_VISITAS = 'collage_visitas';
const ARCHIVO_COLLAGE = 'collage-boda.jpg';

/* ========================= VISITAS (localStorage) ======================== */

function obtenerVistas() {
  const valor = parseInt(localStorage.getItem(CLAVE_VISITAS), 10);
  return Number.isNaN(valor) ? 0 : valor;
}

function sumarVisita() {
  const total = obtenerVistas() + 1;
  localStorage.setItem(CLAVE_VISITAS, String(total));
  const etiqueta = $('visitas');
  if (etiqueta) etiqueta.textContent = String(total);
}

/* ======================== BOTONES INTERACTIVOS ========================== */

function abrirCollage() {
  window.open(ARCHIVO_COLLAGE, '_blank', 'noopener');
}

function descargarCollage() {
  const enlace = document.createElement('a');
  enlace.href = ARCHIVO_COLLAGE;
  enlace.download = 'Album-AMORA.jpg';
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
}

function mezclarFotos() {
  const mosaico = $('mosaico');
  if (!mosaico) return;
  const hijos = Array.from(mosaico.children);
  if (hijos.length < 2) return;
  for (let i = hijos.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [hijos[i], hijos[j]] = [hijos[j], hijos[i]];
  }
  hijos.forEach((elemento) => mosaico.appendChild(elemento));
}

$('btnAbrir')?.addEventListener('click', abrirCollage);
$('btnAbrir2')?.addEventListener('click', abrirCollage);
$('btnDescargar')?.addEventListener('click', descargarCollage);
$('btnDescargar2')?.addEventListener('click', descargarCollage);
$('btnMezclar')?.addEventListener('click', mezclarFotos);

/* ===================== LIBRO DE RECUERDOS (localStorage) ================ */

const CLAVE_RECUERDOS = 'collage_recuerdos';

const TIPOS_RECUERDO = {
  aniversario: '♥ Aniversario',
  boda: ' Boda',
  viaje: ' Viaje',
  otro: '★ Recuerdo'
};

/* --- Almacenamiento: se guarda un arreglo JSON completo en localStorage --- */

function leerRecuerdos() {
  try {
    const crudo = localStorage.getItem(CLAVE_RECUERDOS);
    const lista = crudo ? JSON.parse(crudo) : [];
    return Array.isArray(lista) ? lista : [];
  } catch (error) {
    console.warn('[AMORA] No se pudo leer la lista de recuerdos:', error);
    return [];
  }
}

function escribirRecuerdos(lista) {
  localStorage.setItem(CLAVE_RECUERDOS, JSON.stringify(lista));
}

/* ---------------------------- Fechas y cuenta --------------------------- */

function fechaLocal(iso) {
  const [anio, mes, dia] = String(iso).split('-').map(Number);
  return new Date(anio, (mes || 1) - 1, dia || 1);
}

const HORA_POR_DEFECTO = '12:00';

/* Fecha completa: día guardado + hora del evento (12:00 por defecto). */
function fechaCompleta(recuerdo) {
  const base = fechaLocal(recuerdo.fecha);
  if (Number.isNaN(base.getTime())) return new Date(NaN);
  const [hh, mm] = String(recuerdo.hora || HORA_POR_DEFECTO).split(':').map(Number);
  base.setHours(Number.isNaN(hh) ? 12 : hh, Number.isNaN(mm) ? 0 : mm, 0, 0);
  return base;
}

function diasRestantes(iso) {
  return Math.ceil((fechaCompleta(iso) - Date.now()) / 86400000);
}

/* Cuenta regresiva en MINUTOS, similar a la de cápsula pero con horas y
   minutos reales; incluye el total en minutos. */
function textoCuenta(recuerdo) {
  const diferencia = fechaCompleta(recuerdo).getTime() - Date.now();

  if (Number.isNaN(diferencia)) {
    return { texto: 'Fecha inválida', clase: 'cuenta--pasado', minutos: 0 };
  }

  const minutos = Math.round(diferencia / 60000);

  if (minutos === 0) {
    return { texto: '¡Es este minuto!', clase: 'cuenta--hoy', minutos: 0 };
  }
  if (diferencia < 0) {
    const tras = Math.abs(minutos);
    const horas = Math.floor(tras / 60);
    const restante = tras % 60;
    const texto = tras < 60
      ? 'Hace ' + tras + ' min'
      : 'Hace ' + horas + ' h ' + restante + ' min';
    return { texto, clase: 'cuenta--pasado', minutos };
  }

  const adelante = minutos;
  const dias = Math.floor(adelante / 1440);
  const horas = Math.floor((adelante % 1440) / 60);
  const restante = adelante % 60;

  let texto;
  if (adelante < 60) {
    texto = (adelante === 1 ? 'Falta 1 minuto' : 'Faltan ' + adelante + ' min');
  } else if (dias > 0) {
    texto = 'Faltan ' + dias + ' d ' + horas + ' h ' + restante + ' min';
  } else if (horas > 0) {
    texto = 'Faltan ' + horas + ' h ' + restante + ' min';
  } else {
    texto = 'Faltan ' + adelante + ' min';
  }

  const clase = adelante <= 60 ? 'cuenta--hoy'
    : adelante <= 1440 ? 'cuenta--pronto'
    : 'cuenta--futuro';

  return { texto, clase, minutos: adelante };
}

function fechaLegible(iso) {
  const d = fechaLocal(iso);
  if (Number.isNaN(d.getTime())) return '';
  const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun',
                 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const conAnio = { day: 'numeric', month: 'long', year: 'numeric' };
  try {
    return d.toLocaleDateString('es-MX', conAnio);
  } catch (error) {
    return d.getDate() + ' de ' + meses[d.getMonth()] + ' de ' + d.getFullYear();
  }
}

/* ---------------------------- Aviso flotante ---------------------------- */

let relojAviso = null;

function mostrarAviso(texto, tipo) {
  const aviso = $('avisoFlotante');
  if (!aviso) return;
  aviso.textContent = texto;
  aviso.className = 'aviso-flotante aviso-flotante--' + (tipo || 'ok') + ' visible';
  aviso.hidden = false;
  clearTimeout(relojAviso);
  relojAviso = setTimeout(() => {
    aviso.classList.remove('visible');
    setTimeout(() => { aviso.hidden = true; }, 320);
  }, 2800);
}

/* ------------------------------- Pintado -------------------------------- */

let recuerdosOrdenAscendente = true;

function ordenarRecuerdos(lista) {
  return lista.slice().sort((a, b) => {
    const dif = fechaCompleta(a) - fechaCompleta(b);
    return recuerdosOrdenAscendente ? dif : -dif;
  });
}

function crearTarjeta(recuerdo) {
  const cuenta = textoCuenta(recuerdo);
  const tipo = TIPOS_RECUERDO[recuerdo.tipo] || TIPOS_RECUERDO.otro;

  const item = document.createElement('li');
  item.className = 'recuerdo';
  item.dataset.id = recuerdo.id;

  const vineta = document.createElement('span');
  vineta.className = 'recuerdo__vineta';
  vineta.setAttribute('aria-hidden', 'true');
  vineta.textContent = '◆';

  const cinta = document.createElement('span');
  cinta.className = 'recuerdo__tipo';
  cinta.textContent = tipo;

  const titulo = document.createElement('h3');
  titulo.className = 'recuerdo__titulo';
  titulo.textContent = recuerdo.titulo;

  const fecha = document.createElement('time');
  fecha.className = 'recuerdo__fecha';
  fecha.setAttribute('datetime', recuerdo.fecha);
  fecha.textContent = fechaLegible(recuerdo.fecha) + ' · ' + (recuerdo.hora || HORA_POR_DEFECTO) + ' h';

  const cuentaEtiqueta = document.createElement('span');
  cuentaEtiqueta.className = 'recuerdo__cuenta ' + cuenta.clase;
  cuentaEtiqueta.dataset.cuentaRecuerdo = recuerdo.id;
  cuentaEtiqueta.textContent = cuenta.texto;
  if (Number.isFinite(cuenta.minutos)) {
    const total = Math.abs(cuenta.minutos);
    cuentaEtiqueta.title = 'Equivale a ' + total.toLocaleString('es-MX') + ' minutos';
  }

  item.append(vineta, cinta, titulo, fecha, cuentaEtiqueta);

  if (recuerdo.nota) {
    const nota = document.createElement('p');
    nota.className = 'recuerdo__nota';
    nota.textContent = recuerdo.nota;
    item.appendChild(nota);
  }

  const acciones = document.createElement('div');
  acciones.className = 'recuerdo__acciones';

  const botonEditar = document.createElement('button');
  botonEditar.type = 'button';
  botonEditar.className = 'recuerdo__accion';
  botonEditar.dataset.accion = 'editar';
  botonEditar.textContent = '✎ Editar';

  const botonBorrar = document.createElement('button');
  botonBorrar.type = 'button';
  botonBorrar.className = 'recuerdo__accion recuerdo__accion--peligro';
  botonBorrar.dataset.accion = 'borrar';
  botonBorrar.textContent = '✕ Borrar';

  acciones.append(botonEditar, botonBorrar);
  item.appendChild(acciones);

  return item;
}

function pintarRecuerdos() {
  const lista = leerRecuerdos();
  const contenedor = $('listaRecuerdos');
  const vacio = $('listaVacia');
  const pie = $('listaPie');
  const contador = $('contadorRecuerdos');
  const botonOrden = $('btnOrdenarRecuerdos');
  if (!contenedor) return;

  contenedor.replaceChildren(...ordenarRecuerdos(lista).map(crearTarjeta));

  const total = lista.length;
  contador.textContent = total === 1 ? '1 recuerdo guardado' : total + ' recuerdos guardados';
  vacio.hidden = total > 0;
  pie.hidden = total === 0;
  botonOrden.hidden = total < 2;
  botonOrden.textContent = recuerdosOrdenAscendente
    ? 'Orden: próximos primero'
    : 'Orden: más antiguos primero';

  pintarProximas();
}

/* ---------------------------- Guardar / borrar --------------------------- */

/* id del recuerdo que se está editando (null = se va a crear uno nuevo).
   El recuerdo NUNCA se borra hasta que se guarda la edición: si el usuario
   cierra la página a media edición, no pierde nada. */
let editandoId = null;

function idNuevo() {
  return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function guardarRecuerdo(evento) {
  evento.preventDefault();

  const campoTitulo = $('campoTitulo');
  const campoFecha = $('campoFecha');
  const campoTipo = $('campoTipo');
  const campoNota = $('campoNota');
  const error = $('formError');

  const titulo = campoTitulo.value.trim();
  const fecha = campoFecha.value;
  const hora = $('campoHora').value || HORA_POR_DEFECTO;

  if (!titulo) {
    error.textContent = 'Escribe un título para el recuerdo.';
    error.hidden = false;
    campoTitulo.focus();
    return;
  }
  if (!fecha || Number.isNaN(fechaLocal(fecha).getTime())) {
    error.textContent = 'Elige la fecha importante.';
    error.hidden = false;
    campoFecha.focus();
    return;
  }

  error.hidden = true;

  const lista = leerRecuerdos();
  const datos = {
    id: editandoId || idNuevo(),
    titulo: titulo,
    fecha: fecha,
    hora: hora,
    tipo: campoTipo.value,
    nota: campoNota.value.trim(),
    creada: new Date().toISOString()
  };

  if (editandoId) {
    const i = lista.findIndex((r) => r.id === editandoId);
    if (i >= 0) {
      datos.creada = lista[i].creada || datos.creada;
      lista[i] = datos;
    } else {
      lista.push(datos);
    }
  } else {
    lista.push(datos);
  }

  escribirRecuerdos(lista);

  const eraEdicion = !!editandoId;
  editandoId = null;
  $('btnCancelarEdicion').hidden = true;
  $('formError').hidden = true;

  pintarRecuerdos();
  evento.target.reset();
  campoTitulo.focus();
  mostrarAviso((eraEdicion ? '✎ Recuerdo actualizado: ' : '♥ Recuerdo guardado: ') + titulo, 'ok');
  console.log('[Recuerdos]', eraEdicion ? 'actualizado' : 'guardado', titulo, fecha);
}

function borrarRecuerdo(id) {
  const lista = leerRecuerdos();
  const objetivo = lista.find((r) => r.id === id);
  if (!objetivo) return;
  /* Borrado directo: sin diálogo de confirmación del navegador. */

  escribirRecuerdos(lista.filter((r) => r.id !== id));
  if (editandoId === id) cancelarEdicion();
  pintarRecuerdos();
  mostrarAviso('✕ Recuerdo borrado', 'alerta');
}

function cancelarEdicion() {
  editandoId = null;
  const form = $('formRecuerdo');
  form.reset();
  $('formError').hidden = true;
  $('btnCancelarEdicion').hidden = true;
  $('indicadorEdicion').hidden = true;
  form.querySelector('button[type=submit]').textContent = 'Guardar recuerdo';
}

function editarRecuerdo(id) {
  const objetivo = leerRecuerdos().find((r) => r.id === id);
  if (!objetivo) return;

  editandoId = id;                      // se marca, pero NO se borra de storage
  $('campoTitulo').value = objetivo.titulo;
  $('campoFecha').value = objetivo.fecha;
  $('campoHora').value = objetivo.hora || HORA_POR_DEFECTO;
  $('campoTipo').value = objetivo.tipo || 'otro';
  $('campoNota').value = objetivo.nota || '';

  $('formError').hidden = true;
  $('indicadorEdicion').hidden = false;
  $('btnCancelarEdicion').hidden = false;
  $('formRecuerdo').querySelector('button[type=submit]')
    .textContent = 'Actualizar recuerdo';

  const campo = $('campoTitulo');
  campo.focus();
  campo.setSelectionRange(campo.value.length, campo.value.length);
  $('recuerdos').scrollIntoView({ behavior: 'smooth', block: 'start' });
  mostrarAviso('✎ Editando: ' + objetivo.titulo, 'info');
}

function manejarClicLista(evento) {
  const boton = evento.target.closest('button[data-accion]');
  if (!boton) return;
  const id = boton.closest('.recuerdo')?.dataset.id;
  if (!id) return;
  if (boton.dataset.accion === 'borrar') borrarRecuerdo(id);
  if (boton.dataset.accion === 'editar') editarRecuerdo(id);
}

function borrarTodos() {
  const total = leerRecuerdos().length;
  if (!total) return;
  /* Borrado directo: sin diálogo de confirmación del navegador. */
  escribirRecuerdos([]);
  pintarRecuerdos();
  mostrarAviso('✕ Se borraron ' + total + ' recuerdos', 'alerta');
}

function alternarOrden() {
  recuerdosOrdenAscendente = !recuerdosOrdenAscendente;
  pintarRecuerdos();
}

/* --- Se registran los eventos solo si la sección existe en la página --- */

if ($('formRecuerdo')) {
  $('formRecuerdo').addEventListener('submit', guardarRecuerdo);
  $('listaRecuerdos').addEventListener('click', manejarClicLista);
  $('btnOrdenarRecuerdos').addEventListener('click', alternarOrden);
  $('btnBorrarTodo').addEventListener('click', borrarTodos);
  $('btnCancelarEdicion').addEventListener('click', cancelarEdicion);
  $('formRecuerdo').addEventListener('reset', () => {
    $('formError').hidden = true;
  });
}

/* ======================= INDEXEDDB (fotos y multimedia) ================== */

const BD_NOMBRE = 'collage-boda-db';
const BD_VERSION = 1;
let promesaBD = null;

function abrirBD() {
  if (!('indexedDB' in window)) {
    return Promise.reject(new Error('IndexedDB no está disponible'));
  }
  if (promesaBD) return promesaBD;

  promesaBD = new Promise((resolver, rechazar) => {
    const solicitud = indexedDB.open(BD_NOMBRE, BD_VERSION);

    solicitud.onupgradeneeded = () => {
      const bd = solicitud.result;
      ['fotos', 'mensajes', 'capsulas'].forEach((nombre) => {
        if (!bd.objectStoreNames.contains(nombre)) {
          bd.createObjectStore(nombre, { keyPath: 'id' });
        }
      });
    };

    solicitud.onsuccess = () => resolver(solicitud.result);
    solicitud.onerror = () => rechazar(solicitud.error);
    solicitud.onblocked = () => rechazar(new Error('La base de datos está bloqueada'));
  });

  return promesaBD;
}

function bdTodo(nombre) {
  return abrirBD().then((bd) => new Promise((resolver, rechazar) => {
    const solicitud = bd.transaction(nombre).objectStore(nombre).getAll();
    solicitud.onsuccess = () => resolver(solicitud.result || []);
    solicitud.onerror = () => rechazar(solicitud.error);
  }));
}

function bdGuardar(nombre, objeto) {
  return abrirBD().then((bd) => new Promise((resolver, rechazar) => {
    const transaccion = bd.transaction(nombre, 'readwrite');
    transaccion.objectStore(nombre).put(objeto);
    transaccion.oncomplete = () => resolver(objeto);
    transaccion.onerror = () => rechazar(transaccion.error);
  }));
}

function bdBorrar(nombre, id) {
  return abrirBD().then((bd) => new Promise((resolver, rechazar) => {
    const transaccion = bd.transaction(nombre, 'readwrite');
    transaccion.objectStore(nombre).delete(id);
    transaccion.oncomplete = () => resolver();
    transaccion.onerror = () => rechazar(transaccion.error);
  }));
}

/* ============================ ÁLBUMES =================================== */

const ALBUMES = [
  {
    id: 'preparativos',
    nombre: 'Preparativos',
    icono: '',
    descripcion: 'Los nervios bonitos, el vestido y los últimos detalles antes del «sí».'
  },
  {
    id: 'ceremonia',
    nombre: 'Ceremonia',
    icono: '',
    descripcion: 'El arco, las miradas y el momento en que todo cobró sentido.'
  },
  {
    id: 'sesion',
    nombre: 'Sesión fotográfica',
    icono: '',
    descripcion: 'Retratos de los novios entre luces, humo y paisajes.'
  },
  {
    id: 'recepcion',
    nombre: 'Recepción',
    icono: '',
    descripcion: 'El salón, la mesa, el pastel y la celebración con quienes más quieres.'
  },
  {
    id: 'luna-de-miel',
    nombre: 'Luna de miel',
    icono: '',
    descripcion: 'El primer viaje como esposos. Aquí empieza otro capítulo.'
  }
];

const ALBUM_TODOS = {
  id: 'todos',
  nombre: 'Todos los momentos',
  icono: '◆',
  descripcion: 'La historia completa, del primer detalle al último baile.'
};

const FOTOS_BASE = [
  {
    id: 'f1', album: 'recepcion', src: 'fotos/foto-01.jpg',
    alt: 'Salón de recepción decorado con cortinas', pie: 'El salón'
  },
  {
    id: 'f2', album: 'ceremonia', src: 'fotos/foto-04.jpg',
    alt: 'Arco de ceremonia con letrero Nuestra Boda', pie: 'El arco'
  },
  {
    id: 'f3', album: 'sesion', src: 'fotos/foto-08.jpg',
    alt: 'Pareja de novios posando entre humo blanco', pie: 'Los novios'
  },
  {
    id: 'f4', album: 'recepcion', src: 'fotos/foto-03.jpg',
    alt: 'Mesa de los novios con flores y velas', pie: 'Mesa de los novios'
  },
  {
    id: 'f5', album: 'ceremonia', src: 'fotos/foto-06.jpg',
    alt: 'Patio de ceremonia con luces al atardecer', pie: 'Al atardecer'
  },
  {
    id: 'f6', album: 'recepcion', src: 'fotos/foto-09.jpg',
    alt: 'Mesa principal decorada con flores y cortina', pie: 'La decoración'
  },
  {
    id: 'f7', album: 'recepcion', src: 'fotos/foto-10.jpg',
    alt: 'Detalle de globos y pastel de boda', pie: 'El pastel'
  },
  {
    id: 'f8', album: 'preparativos', src: 'fotos/foto-11.jpg',
    alt: 'Retrato de los novios contra una pared de piedra', pie: 'Listos para el gran día'
  }
];

let albumActual = 'todos';
let fotosUsuario = [];
const urlsFotosUsuario = new Map();

function urlFotoUsuario(foto) {
  if (!urlsFotosUsuario.has(foto.id)) {
    urlsFotosUsuario.set(foto.id, URL.createObjectURL(foto.blob));
  }
  return urlsFotosUsuario.get(foto.id);
}

function obtenerCatalogoFotos() {
  const base = FOTOS_BASE.map((foto) => ({ ...foto, propia: false }));
  const propias = fotosUsuario
    .slice()
    .sort((a, b) => new Date(a.creada) - new Date(b.creada))
    .map((foto) => ({
      id: foto.id,
      album: foto.album,
      alt: foto.nombre || 'Fotografía añadida',
      pie: foto.nombre || 'Recuerdo añadido',
      propia: true,
      src: urlFotoUsuario(foto)
    }));
  return base.concat(propias);
}

function nombreAlbum(id) {
  if (id === 'todos') return ALBUM_TODOS.nombre;
  return ALBUMES.find((album) => album.id === id)?.nombre || 'Álbum';
}

function pintarAlbumes() {
  const contenedor = $('listaAlbumes');
  if (!contenedor) return;

  const fotos = obtenerCatalogoFotos();
  const albumes = [ALBUM_TODOS, ...ALBUMES];

  const tarjetas = albumes.map((album) => {
    const delAlbum = album.id === 'todos'
      ? fotos
      : fotos.filter((foto) => foto.album === album.id);

    let portada = null;
    if (album.id === 'todos') portada = ARCHIVO_COLLAGE;
    else if (delAlbum.length) portada = delAlbum[0].src;

    const tarjeta = document.createElement('button');
    tarjeta.type = 'button';
    tarjeta.className = 'album-card' + (albumActual === album.id ? ' is-activo' : '');
    tarjeta.dataset.album = album.id;
    tarjeta.setAttribute('aria-pressed', albumActual === album.id ? 'true' : 'false');

    const marco = document.createElement('span');
    marco.className = 'album-card__portada';
    if (portada) {
      const img = document.createElement('img');
      img.src = portada;
      img.alt = '';
      img.loading = 'lazy';
      marco.appendChild(img);
    } else {
      const vacia = document.createElement('span');
      vacia.className = 'album-card__vacia';
      vacia.textContent = album.icono;
      marco.appendChild(vacia);
    }

    const cuerpo = document.createElement('span');
    cuerpo.className = 'album-card__cuerpo';

    const nombre = document.createElement('span');
    nombre.className = 'album-card__nombre';
    nombre.textContent = album.nombre;

    const descripcion = document.createElement('span');
    descripcion.className = 'album-card__desc';
    descripcion.textContent = album.descripcion;

    const meta = document.createElement('span');
    meta.className = 'album-card__meta';
    meta.textContent = delAlbum.length === 0
      ? 'Sin fotos todavía'
      : (delAlbum.length === 1 ? '1 foto' : delAlbum.length + ' fotos');

    cuerpo.append(nombre, descripcion, meta);
    tarjeta.append(marco, cuerpo);
    return tarjeta;
  });

  contenedor.replaceChildren(...tarjetas);
}

function crearPolaroid(foto) {
  const figura = document.createElement('figure');
  figura.className = 'polaroid';
  figura.dataset.id = foto.id;

  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'polaroid__abrir';
  boton.dataset.accion = 'ver';
  boton.setAttribute('aria-label', 'Ampliar fotografía: ' + foto.pie);

  const img = document.createElement('img');
  img.src = foto.src;
  img.alt = foto.alt;
  img.loading = 'lazy';
  boton.appendChild(img);

  const pie = document.createElement('figcaption');
  pie.textContent = foto.pie;
  const etiquetaAlbum = document.createElement('span');
  etiquetaAlbum.className = 'polaroid__album';
  etiquetaAlbum.textContent = nombreAlbum(foto.album);
  pie.appendChild(etiquetaAlbum);

  figura.append(boton, pie);

  if (foto.propia) {
    const borrar = document.createElement('button');
    borrar.type = 'button';
    borrar.className = 'polaroid__borrar';
    borrar.dataset.accion = 'borrar';
    borrar.setAttribute('aria-label', 'Eliminar fotografía: ' + foto.pie);
    borrar.textContent = '✕';
    figura.appendChild(borrar);
  }

  return figura;
}

function pintarMosaico() {
  const contenedor = $('mosaico');
  if (!contenedor) return;

  const fotos = obtenerCatalogoFotos().filter((foto) => {
    return albumActual === 'todos' || foto.album === albumActual;
  });

  contenedor.replaceChildren(...fotos.map(crearPolaroid));

  const titulo = $('albumTitulo');
  const descripcion = $('albumDescripcion');
  const vacio = $('albumVacio');
  const etiquetaAgregar = $('etiquetaAgregarFotos');

  if (titulo) {
    titulo.textContent = albumActual === 'todos'
      ? 'Todas las fotografías'
      : nombreAlbum(albumActual);
  }

  if (descripcion) {
    const album = albumActual === 'todos'
      ? ALBUM_TODOS
      : ALBUMES.find((a) => a.id === albumActual);
    descripcion.textContent = album ? album.descripcion : '';
  }

  if (vacio) vacio.hidden = fotos.length > 0;

  /* Solo se pueden añadir fotos cuando hay un álbum concreto seleccionado. */
  if (etiquetaAgregar) etiquetaAgregar.hidden = albumActual === 'todos';
}

function seleccionarAlbum(id) {
  albumActual = ALBUMES.some((album) => album.id === id) ? id : 'todos';
  pintarAlbumes();
  pintarMosaico();
  const barra = document.querySelector('.album-barra');
  if (barra) barra.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function cargarFotosUsuario() {
  try {
    fotosUsuario = await bdTodo('fotos');
  } catch (error) {
    console.warn('[AMORA] No se pudieron leer las fotos añadidas:', error);
    fotosUsuario = [];
  }
}

async function agregarFotosUsuario(archivos) {
  if (!archivos.length) return;
  if (albumActual === 'todos') {
    mostrarAviso('Elige primero un álbum para añadir fotografías.', 'alerta');
    return;
  }

  const albumDestino = albumActual;
  let guardadas = 0;

  for (const archivo of archivos) {
    if (!archivo.type.startsWith('image/')) {
      mostrarAviso('Solo se pueden añadir imágenes.', 'alerta');
      continue;
    }
    if (archivo.size > 10 * 1024 * 1024) {
      mostrarAviso('La imagen "' + archivo.name + '" supera los 10 MB.', 'alerta');
      continue;
    }

    const foto = {
      id: 'fu' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      album: albumDestino,
      nombre: archivo.name.replace(/\.[^.]+$/, ''),
      tipo: archivo.type,
      blob: archivo,
      creada: new Date().toISOString()
    };

    try {
      await bdGuardar('fotos', foto);
      guardadas += 1;
    } catch (error) {
      console.error('[AMORA] No se pudo guardar la foto:', error);
      mostrarAviso('No se pudo guardar una de las fotografías.', 'alerta');
    }
  }

  if (guardadas > 0) {
    await cargarFotosUsuario();
    pintarAlbumes();
    pintarMosaico();
    mostrarAviso('♥ ' + guardadas + (guardadas === 1 ? ' foto añadida' : ' fotos añadidas'), 'ok');
  }
}

async function borrarFotoPropia(id) {
  const foto = fotosUsuario.find((f) => f.id === id);
  if (!foto) return;
  /* Borrado directo: sin diálogo de confirmación del navegador. */

  try {
    await bdBorrar('fotos', id);
    if (urlsFotosUsuario.has(id)) {
      URL.revokeObjectURL(urlsFotosUsuario.get(id));
      urlsFotosUsuario.delete(id);
    }
    await cargarFotosUsuario();
    pintarAlbumes();
    pintarMosaico();
    mostrarAviso('✕ Fotografía eliminada', 'alerta');
  } catch (error) {
    console.error('[AMORA] No se pudo eliminar la foto:', error);
    mostrarAviso('No se pudo eliminar la fotografía.', 'alerta');
  }
}

$('listaAlbumes')?.addEventListener('click', (evento) => {
  const tarjeta = evento.target.closest('.album-card');
  if (!tarjeta) return;
  seleccionarAlbum(tarjeta.dataset.album);
});

$('btnVerTodas')?.addEventListener('click', () => seleccionarAlbum('todos'));

$('mosaico')?.addEventListener('click', (evento) => {
  const boton = evento.target.closest('button[data-accion]');
  if (!boton) return;
  const figura = boton.closest('.polaroid');
  if (!figura) return;

  const foto = obtenerCatalogoFotos().find((f) => f.id === figura.dataset.id);
  if (!foto) return;

  if (boton.dataset.accion === 'ver') {
    abrirVisor(foto.src, foto.alt, foto.pie);
  }
  if (boton.dataset.accion === 'borrar') {
    borrarFotoPropia(foto.id);
  }
});

$('inputFotosAlbum')?.addEventListener('change', async (evento) => {
  const archivos = Array.from(evento.target.files || []);
  evento.target.value = '';
  await agregarFotosUsuario(archivos);
});

/* ========================== MODO PRESENTACIÓN =========================== */

let presentacionFotos = [];
let presentacionIndice = 0;
let presentacionPausada = false;
let presentacionTemporizador = null;
let presentacionActiva = false;
let presentacionVelocidad = 3000;
let presentacionTransicion = 'fundido';
let musicaURL = null;
let focoAntesPresentacion = null;

const audioPresentacion = new Audio();
audioPresentacion.loop = true;
audioPresentacion.volume = 0.55;

function solicitarPantallaCompleta(elemento) {
  if (!elemento || !elemento.requestFullscreen) return;
  try {
    const solicitud = elemento.requestFullscreen();
    if (solicitud && solicitud.catch) solicitud.catch(() => {});
  } catch (error) {
    console.warn('[AMORA] Pantalla completa no disponible:', error);
  }
}

function salirPantallaCompleta() {
  if (!document.fullscreenElement || !document.exitFullscreen) return;
  try {
    const solicitud = document.exitFullscreen();
    if (solicitud && solicitud.catch) solicitud.catch(() => {});
  } catch (error) {
    console.warn('[AMORA] No se pudo salir de pantalla completa:', error);
  }
}

function actualizarSelectPresentacion() {
  const selector = $('presentacionAlbum');
  if (!selector) return;

  const anterior = selector.value || 'todos';
  const opciones = [
    { valor: 'todos', texto: 'Todos los momentos' },
    ...ALBUMES.map((album) => ({ valor: album.id, texto: album.nombre }))
  ];

  selector.replaceChildren(...opciones.map((opcion) => {
    const elemento = document.createElement('option');
    elemento.value = opcion.valor;
    elemento.textContent = opcion.texto;
    return elemento;
  }));

  selector.value = opciones.some((opcion) => opcion.valor === anterior)
    ? anterior
    : 'todos';
}

function mostrarFotoPresentacion() {
  const foto = presentacionFotos[presentacionIndice];
  if (!foto) return;

  const imagen = $('presentacionImagen');
  const escena = $('presentacionEscena');

  imagen.src = foto.src;
  imagen.alt = foto.pie;
  $('presentacionPie').textContent = foto.pie;
  $('presentacionContador').textContent =
    (presentacionIndice + 1) + ' / ' + presentacionFotos.length;

  escena.dataset.transicion = presentacionTransicion;
  imagen.classList.remove('entra');
  void imagen.offsetWidth;
  imagen.classList.add('entra');

  /* Se precarga la siguiente fotografía para que el cambio sea instantáneo. */
  const siguiente = presentacionFotos[(presentacionIndice + 1) % presentacionFotos.length];
  if (siguiente) {
    const precarga = new Image();
    precarga.src = siguiente.src;
  }
}

function programarAvancePresentacion() {
  clearTimeout(presentacionTemporizador);
  if (!presentacionActiva || presentacionPausada) return;

  presentacionTemporizador = setTimeout(() => {
    cambiarFotoPresentacion(1);
  }, presentacionVelocidad);
}

function cambiarFotoPresentacion(paso) {
  if (!presentacionFotos.length) return;
  const total = presentacionFotos.length;
  presentacionIndice = (presentacionIndice + paso + total) % total;
  mostrarFotoPresentacion();
  programarAvancePresentacion();
}

function actualizarBotonPausa() {
  const boton = $('btnPresPausa');
  if (!boton) return;
  boton.textContent = presentacionPausada ? '▶ Reanudar' : 'Pausa Pausa';
  boton.setAttribute('aria-label', presentacionPausada
    ? 'Reanudar presentación'
    : 'Pausar presentación');
}

function iniciarMusicaPresentacion() {
  if (!musicaURL) {
    audioPresentacion.pause();
    return;
  }
  audioPresentacion.src = musicaURL;
  audioPresentacion.currentTime = 0;
  audioPresentacion.play().catch(() => {
    console.warn('[AMORA] El navegador bloqueó la música hasta una nueva interacción.');
  });
}

function iniciarPresentacion() {
  const selector = $('presentacionAlbum');
  const album = selector ? selector.value : 'todos';

  presentacionFotos = obtenerCatalogoFotos()
    .filter((foto) => album === 'todos' || foto.album === album)
    .map((foto) => ({
      src: foto.src,
      pie: foto.pie + ' · ' + nombreAlbum(foto.album)
    }));

  if (!presentacionFotos.length) {
    mostrarAviso('Ese álbum todavía no tiene fotografías para presentar.', 'alerta');
    return;
  }

  presentacionVelocidad = parseInt($('presentacionVelocidad')?.value, 10) || 3000;
  presentacionTransicion = $('presentacionTransicion')?.value || 'fundido';
  presentacionIndice = 0;
  presentacionPausada = false;
  presentacionActiva = true;
  focoAntesPresentacion = document.activeElement;

  $('presentacionVelocidadInline').value = String(presentacionVelocidad);

  const overlay = $('presentacionOverlay');
  overlay.hidden = false;
  document.body.classList.add('sin-scroll');
  $('presentacionEscena').dataset.transicion = presentacionTransicion;

  /* Pantalla completa real cuando el navegador lo permite. */
  solicitarPantallaCompleta(overlay);

  actualizarBotonPausa();
  mostrarFotoPresentacion();
  programarAvancePresentacion();
  iniciarMusicaPresentacion();
  $('btnPresPausa').focus();
}

function alternarPausaPresentacion() {
  if (!presentacionActiva) return;

  presentacionPausada = !presentacionPausada;
  actualizarBotonPausa();

  if (presentacionPausada) {
    clearTimeout(presentacionTemporizador);
    audioPresentacion.pause();
  } else {
    programarAvancePresentacion();
    if (musicaURL) {
      audioPresentacion.play().catch(() => {});
    }
  }
}

function detenerPresentacion() {
  presentacionActiva = false;
  presentacionPausada = false;
  clearTimeout(presentacionTemporizador);
  audioPresentacion.pause();

  const overlay = $('presentacionOverlay');
  overlay.hidden = true;
  document.body.classList.remove('sin-scroll');

  salirPantallaCompleta();

  actualizarBotonPausa();
  if (focoAntesPresentacion && typeof focoAntesPresentacion.focus === 'function') {
    focoAntesPresentacion.focus();
  } else {
    $('btnIniciarPresentacion')?.focus();
  }
}

function cambiarVelocidadPresentacion(valor) {
  const numero = parseInt(valor, 10);
  presentacionVelocidad = Number.isNaN(numero) ? 3000 : numero;

  const principal = $('presentacionVelocidad');
  const interno = $('presentacionVelocidadInline');
  if (principal) principal.value = String(presentacionVelocidad);
  if (interno) interno.value = String(presentacionVelocidad);

  if (presentacionActiva && !presentacionPausada) {
    programarAvancePresentacion();
  }
}

function alternarPantallaCompleta() {
  const overlay = $('presentacionOverlay');
  if (!document.fullscreenElement) {
    solicitarPantallaCompleta(overlay);
  } else {
    salirPantallaCompleta();
  }
}

$('btnIniciarPresentacion')?.addEventListener('click', iniciarPresentacion);
$('btnPresentacionHero')?.addEventListener('click', iniciarPresentacion);
$('btnPresAnterior')?.addEventListener('click', () => cambiarFotoPresentacion(-1));
$('btnPresSiguiente')?.addEventListener('click', () => cambiarFotoPresentacion(1));
$('btnPresPausa')?.addEventListener('click', alternarPausaPresentacion);
$('btnPresCerrar')?.addEventListener('click', detenerPresentacion);
$('btnPresPantalla')?.addEventListener('click', alternarPantallaCompleta);

$('presentacionVelocidad')?.addEventListener('change', (evento) => {
  cambiarVelocidadPresentacion(evento.target.value);
});

$('presentacionVelocidadInline')?.addEventListener('change', (evento) => {
  cambiarVelocidadPresentacion(evento.target.value);
});

$('presentacionTransicion')?.addEventListener('change', (evento) => {
  presentacionTransicion = evento.target.value;
  if (presentacionActiva) {
    $('presentacionEscena').dataset.transicion = presentacionTransicion;
  }
});

$('presentacionMusica')?.addEventListener('change', (evento) => {
  const archivo = evento.target.files && evento.target.files[0];
  evento.target.value = '';
  if (!archivo) return;

  if (!archivo.type.startsWith('audio/')) {
    mostrarAviso('Elige un archivo de audio válido.', 'alerta');
    return;
  }

  if (musicaURL) URL.revokeObjectURL(musicaURL);
  musicaURL = URL.createObjectURL(archivo);
  $('presentacionMusicaNombre').textContent = ' ' + archivo.name;
  $('presentacionMusicaNombre').title = archivo.name;

  if (presentacionActiva && !presentacionPausada) {
    iniciarMusicaPresentacion();
  }
});

document.addEventListener('fullscreenchange', () => {
  const boton = $('btnPresPantalla');
  if (!boton) return;
  boton.textContent = document.fullscreenElement
    ? '⛶ Salir de pantalla completa'
    : '⛶ Pantalla completa';
});

/* ========================== VISOR DE FOTOGRAFÍA ========================== */

let focoAntesVisor = null;

function abrirVisor(src, alt, pie) {
  if (!src) return;
  focoAntesVisor = document.activeElement;
  $('visorImagen').src = src;
  $('visorImagen').alt = alt || 'Fotografía ampliada';
  $('visorPie').textContent = pie || '';
  $('visorOverlay').hidden = false;
  document.body.classList.add('sin-scroll');
  $('btnCerrarVisor').focus();
}

function cerrarVisor() {
  $('visorOverlay').hidden = true;
  $('visorImagen').removeAttribute('src');
  if ($('presentacionOverlay').hidden) {
    document.body.classList.remove('sin-scroll');
  }
  if (focoAntesVisor && typeof focoAntesVisor.focus === 'function') {
    focoAntesVisor.focus();
  }
}

$('btnCerrarVisor')?.addEventListener('click', cerrarVisor);
$('visorOverlay')?.addEventListener('click', (evento) => {
  if (evento.target === $('visorOverlay')) cerrarVisor();
});

document.addEventListener('keydown', (evento) => {
  const presentacionAbierta = $('presentacionOverlay') && !$('presentacionOverlay').hidden;
  const visorAbierto = $('visorOverlay') && !$('visorOverlay').hidden;

  if (presentacionAbierta) {
    if (evento.key === 'Escape') {
      if (document.fullscreenElement) salirPantallaCompleta();
      else detenerPresentacion();
      return;
    }

    if (evento.key === 'ArrowLeft') {
      evento.preventDefault();
      cambiarFotoPresentacion(-1);
      return;
    }

    if (evento.key === 'ArrowRight') {
      evento.preventDefault();
      cambiarFotoPresentacion(1);
      return;
    }

    const enControl = evento.target.closest('button, select, input, textarea');
    if (evento.code === 'Space' && !enControl) {
      evento.preventDefault();
      alternarPausaPresentacion();
      return;
    }

    if ((evento.key === 'f' || evento.key === 'F') && !enControl) {
      evento.preventDefault();
      alternarPantallaCompleta();
    }
    return;
  }

  if (visorAbierto && evento.key === 'Escape') {
    cerrarVisor();
  }
});

/* ===================== AVISOS DE FECHAS (MINUTOS) ====================== */

const CLAVE_AVISOS = 'collage_avisos_config';
const CLAVE_AVISOS_ENVIADOS = 'collage_avisos_enviados';

function leerConfigAvisos() {
  try {
    const config = JSON.parse(localStorage.getItem(CLAVE_AVISOS) || 'null');
    if (config && typeof config === 'object') {
      /* Opciones actuales: 2, 5, 10 o 15 minutos. Valores antiguos
         (30, 60, 180, 1440) se migran al máximo actual. */
      const opciones = [2, 5, 10, 15];
      const guardado = Number(config.minutos);
      const minutos = opciones.includes(guardado) ? guardado : 15;
      return {
        activado: config.activado !== false, /* activado por defecto */
        minutos: minutos
      };
    }
  } catch (error) {
    console.warn('[AMORA] Configuración de avisos ilegible:', error);
  }
  return { activado: true, minutos: 15 };
}

function guardarConfigAvisos(config) {
  localStorage.setItem(CLAVE_AVISOS, JSON.stringify(config));
}

function permisoAvisos() {
  return ('Notification' in window) ? Notification.permission : 'unsupported';
}

function isoMinuto(fecha) {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  const hora = String(fecha.getHours()).padStart(2, '0');
  const minuto = String(fecha.getMinutes()).padStart(2, '0');
  return anio + '-' + mes + '-' + dia + ' ' + hora + ':' + minuto;
}

/* Los aniversarios y las bodas se repiten cada año conservando la hora
   guardada; el resto de fechas solo se avisa mientras estén en el futuro. */
function proximaOcurrencia(recuerdo) {
  const recurrente = recuerdo.tipo === 'aniversario' || recuerdo.tipo === 'boda';
  const objetivo = fechaCompleta(recuerdo);
  if (Number.isNaN(objetivo.getTime())) return null;

  if (recurrente) {
    let fecha = new Date(objetivo);
    fecha.setFullYear(new Date().getFullYear());
    if (fecha.getTime() <= Date.now() - 60000) {
      fecha = new Date(objetivo);
      fecha.setFullYear(new Date().getFullYear() + 1);
    }
    return fecha;
  }

  return objetivo.getTime() > Date.now() ? objetivo : null;
}

/* Texto en vivo: horas y minutos restantes (minutos cuando faltan menos de 60). */
function textoReloj(diferencia) {
  if (diferencia <= 0) return 'Momento de vivirlo';
  const minutos = Math.max(1, Math.round(diferencia / 60000));
  const dias = Math.floor(minutos / 1440);
  const horas = Math.floor((minutos % 1440) / 60);
  const restante = minutos % 60;

  if (minutos < 60) return 'Faltan ' + minutos + ' min';
  if (dias > 0) return 'Faltan ' + dias + ' d ' + horas + ' h ' + restante + ' min';
  if (horas > 0) return 'Faltan ' + horas + ' h ' + restante + ' min';
  return 'Faltan ' + minutos + ' min';
}

function textoMinutosProximos(diferencia) {
  if (diferencia <= 0) return '¡Es ahora!';
  return textoReloj(diferencia);
}

function pintarProximas() {
  const lista = $('listaProximas');
  if (!lista) return;

  const mesesCortos = ['ene', 'feb', 'mar', 'abr', 'may', 'jun',
                       'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  const eventos = leerRecuerdos()
    .map((recuerdo) => ({ recuerdo, fecha: proximaOcurrencia(recuerdo) }))
    .filter((evento) => evento.fecha)
    .map((evento) => ({ ...evento, quedan: evento.fecha.getTime() - Date.now() }))
    .sort((a, b) => a.fecha - b.fecha)
    .slice(0, 6);

  const elementos = eventos.map((evento) => {
    const item = document.createElement('li');
    item.className = 'proxima';

    const fecha = document.createElement('span');
    fecha.className = 'proxima__fecha';
    const dia = document.createElement('strong');
    dia.textContent = String(evento.fecha.getDate());
    const mes = document.createElement('span');
    mes.textContent = mesesCortos[evento.fecha.getMonth()];
    fecha.append(dia, mes);

    const cuerpo = document.createElement('span');
    cuerpo.className = 'proxima__cuerpo';
    const titulo = document.createElement('strong');
    titulo.textContent = evento.recuerdo.titulo;

    const detalle = document.createElement('span');
    const fechaTexto = evento.fecha.toLocaleString('es-MX', {
      day: 'numeric', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
    const repite = (evento.recuerdo.tipo === 'aniversario' || evento.recuerdo.tipo === 'boda')
      ? ' · cada año'
      : '';
    const reloj = textoMinutosProximos(evento.quedan);
    const totalMinutos = Math.max(1, Math.round(Math.abs(evento.quedan) / 60000));
    detalle.textContent = reloj + ' (' + totalMinutos.toLocaleString('es-MX') +
      ' min) · ' + fechaTexto + repite;

    cuerpo.append(titulo, detalle);
    item.dataset.fechaProxima = evento.fecha.getTime();
    item.append(fecha, cuerpo);
    return item;
  });

  lista.replaceChildren(...elementos);
  $('proximasVacio').hidden = eventos.length > 0;
}

/* Cada 20 segundos el reloj de aviso y el de recuerdos se recalculan,
   o se vuelve a pintar cuando un evento acaba de ocurrir. */
function actualizarRelojProximas() {
  const lista = $('listaProximas');
  if (lista) {
    let hayCambio = false;
    Array.from(lista.children).forEach((item) => {
      const objetivo = Number(item.dataset.fechaProxima);
      if (!objetivo) return;
      const quedan = objetivo - Date.now();
      if (quedan <= 0 && !item.classList.contains('proxima--hoy')) {
        hayCambio = true;
        return;
      }
      const detalle = item.querySelector('.proxima__cuerpo span');
      if (!detalle) return;
      const partes = detalle.textContent.split('·');
      const totalMinutos = Math.max(1, Math.round(Math.abs(quedan) / 60000));
      detalle.textContent = textoMinutosProximos(quedan) + ' (' +
        totalMinutos.toLocaleString('es-MX') + ' min) ·' + partes.slice(1).join('·');
      item.classList.toggle('proxima--hoy', quedan <= 0);
    });
    if (hayCambio) pintarProximas();
  }

  /* Actualiza también las etiquetas del libro de fechas. */
  document.querySelectorAll('[data-cuenta-recuerdo]').forEach((elemento) => {
    const id = elemento.dataset.cuentaRecuerdo;
    const recuerdo = leerRecuerdos().find((r) => r.id === id);
    if (!recuerdo) return;
    const cuenta = textoCuenta(recuerdo);
    elemento.textContent = cuenta.texto;
    elemento.className = 'recuerdo__cuenta ' + cuenta.clase;
  });

  actualizarProximoAviso();
}

/* Indicador en vivo: dice con palabras cuándo saltará el próximo aviso.
   Se refresca con el mismo reloj de la lista (cada 20 segundos). */
function actualizarProximoAviso() {
  const destino = $('proximoAviso');
  if (!destino) return;

  const config = leerConfigAvisos();
  if (!config.activado) {
    destino.textContent = 'avisos desactivados: pulsa «Activar avisos».';
    return;
  }

  const eventos = leerRecuerdos()
    .map((recuerdo) => ({ recuerdo, fecha: proximaOcurrencia(recuerdo) }))
    .filter((evento) => evento.fecha)
    .map((evento) => ({ ...evento, quedan: evento.fecha.getTime() - Date.now() }))
    .sort((a, b) => a.quedan - b.quedan);

  if (!eventos.length) {
    destino.textContent = 'aún no guardas eventos. Crea uno en «Fechas y recuerdos».';
    return;
  }

  const ventanaMs = config.minutos * 60000;
  const enVentana = eventos.find((evento) => evento.quedan <= ventanaMs);

  if (enVentana) {
    if (enVentana.quedan <= 0) {
      destino.textContent = ' «' + enVentana.recuerdo.titulo + '» es ahora mismo.';
    } else {
      const min = Math.max(1, Math.round(enVentana.quedan / 60000));
      destino.textContent = ' «' + enVentana.recuerdo.titulo +
        '» ya está en tu ventana: falta ' + min + ' min y el aviso está activo.';
    }
    return;
  }

  const proximo = eventos[0];
  const hastaVentana = Math.max(1, Math.round((proximo.quedan - ventanaMs) / 60000));
  destino.textContent = ' «' + proximo.recuerdo.titulo + '» entrará en la ventana en ' +
    hastaVentana + ' min (te aviso con ' + config.minutos + ' min de anticipación).';
}

function pintarEstadoAvisos() {
  const estado = $('estadoAvisos');
  const boton = $('btnActivarAvisos');
  const selector = $('minutosAviso');
  if (!estado || !boton) return;

  const config = leerConfigAvisos();
  let texto = config.activado ? 'Activos · en esta página' : 'Sin activar';
  let clase = config.activado ? 'badge-aviso--ok' : '';
  const textoBoton = config.activado ? 'Desactivar avisos' : 'Activar avisos';

  estado.className = 'badge-aviso ' + clase;
  estado.textContent = texto;
  boton.textContent = textoBoton;
  boton.disabled = false;

  if (selector) selector.value = String(config.minutos);
}

async function enviarNotificacion(titulo, cuerpo, etiqueta) {
  /* AMORA muestra los recordatorios directamente dentro de la página. */
  mostrarRecordatorioEnPagina(titulo, cuerpo);
  return true;
}

/* Banner grande dentro de la página, persistente varios segundos. */
function mostrarRecordatorioEnPagina(titulo, cuerpo) {
  const banner = document.createElement('div');
  banner.className = 'recordatorio-pag';

  const icono = document.createElement('span');
  icono.className = 'recordatorio-pag__icono';
  icono.setAttribute('aria-hidden', 'true');
  icono.textContent = '🔔';

  const cuerpoBanner = document.createElement('div');
  cuerpoBanner.className = 'recordatorio-pag__cuerpo';

  const fortalecido = document.createElement('strong');
  fortalecido.textContent = titulo;

  const texto = document.createElement('span');
  texto.textContent = cuerpo;

  const cerrar = document.createElement('button');
  cerrar.className = 'recordatorio-pag__cerrar';
  cerrar.type = 'button';
  cerrar.setAttribute('aria-label', 'Cerrar recordatorio');
  cerrar.textContent = '✕';
  cerrar.addEventListener('click', () => banner.remove());

  cuerpoBanner.append(fortalecido, texto);
  banner.append(icono, cuerpoBanner, cerrar);
  document.body.appendChild(banner);
  sonarCampanita();

  /* El aviso permanece visible hasta que la persona lo cierre. */
}

/* Campanita suave de dos notas al entrar un aviso (si el navegador
   permite reproducir audio; si no, se omite sin romper nada). */
function sonarCampanita() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const contexto = new AudioCtx();
    [660, 880].forEach((frecuencia, indice) => {
      const inicio = contexto.currentTime + indice * 0.18;
      const oscilador = contexto.createOscillator();
      const ganancia = contexto.createGain();
      oscilador.type = 'sine';
      oscilador.frequency.value = frecuencia;
      ganancia.gain.setValueAtTime(0.0001, inicio);
      ganancia.gain.exponentialRampToValueAtTime(0.16, inicio + 0.03);
      ganancia.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.5);
      oscilador.connect(ganancia);
      ganancia.connect(contexto.destination);
      oscilador.start(inicio);
      oscilador.stop(inicio + 0.55);
    });
    setTimeout(() => contexto.close().catch(() => {}), 1600);
  } catch (error) {
    /* Sin audio disponible: no es un problema. */
  }
}

/* Confeti de pétalos a pantalla completa en el momento exacto. */
let limpiezaConfeti = null;

function celebrarAhora() {
  const previo = document.getElementById('lluviaAhora');
  if (previo) previo.remove();

  const lluvia = document.createElement('div');
  lluvia.className = 'lluvia-cartas lluvia-cartas--fija';
  lluvia.id = 'lluviaAhora';

  for (let i = 0; i < 28; i++) {
    const petalo = document.createElement('span');
    petalo.className = 'petalo-carta' + (i % 3 === 1 ? ' petalo-carta--oro' : '');
    const tamano = 10 + Math.random() * 14;
    petalo.style.left = (2 + Math.random() * 96).toFixed(1) + '%';
    petalo.style.width = tamano.toFixed(1) + 'px';
    petalo.style.height = (tamano * 0.8).toFixed(1) + 'px';
    petalo.style.setProperty('--retraso', (Math.random() * 1.4).toFixed(2) + 's');
    petalo.style.setProperty('--duracion', (3 + Math.random() * 2.4).toFixed(2) + 's');
    petalo.style.setProperty('--deriva', Math.round(Math.random() * 140 - 70) + 'px');
    petalo.style.setProperty('--giro', Math.round(Math.random() * 420 - 160) + 'deg');
    lluvia.appendChild(petalo);
  }

  document.body.appendChild(lluvia);
  if (limpiezaConfeti) clearTimeout(limpiezaConfeti);
  limpiezaConfeti = setTimeout(() => lluvia.remove(), 6500);
}

async function revisarAvisos(manual) {
  const config = leerConfigAvisos();

  /* Ya no exige permiso del navegador: si el sistema no muestra la
     notificación, el respaldo lo enseña dentro de la página. */
  if (!config.activado) {
    if (manual) {
      mostrarAviso('Los avisos están desactivados. Pulsa «Activar avisos».', 'info');
    }
    return;
  }

  let enviados = {};
  try {
    enviados = JSON.parse(localStorage.getItem(CLAVE_AVISOS_ENVIADOS) || '{}') || {};
  } catch (error) {
    enviados = {};
  }

  const ahora = Date.now();
  let total = 0;

  for (const recuerdo of leerRecuerdos()) {
    const fecha = proximaOcurrencia(recuerdo);
    if (!fecha) continue;

    const restanteMs = fecha.getTime() - ahora;
    const minutos = Math.max(0, Math.ceil(restanteMs / 60000));
    /* Avisamos dentro de la ventana elegida, al faltar un minuto y al llegar
       la hora. El aviso de inicio se admite durante el primer minuto del evento. */
    if (restanteMs > config.minutos * 60000 || restanteMs < -60000) continue;

    let etapa;
    if (restanteMs <= 0) etapa = 'ahora';
    else if (restanteMs <= 60000) etapa = 'ultimo';
    else etapa = 'ventana';

    const clave = recuerdo.id + '|' + isoMinuto(fecha) + '|' + etapa;
    if (enviados[clave]) continue;

    const tipo = TIPOS_RECUERDO[recuerdo.tipo] || TIPOS_RECUERDO.otro;
    const fechaTexto = fecha.toLocaleString('es-MX', {
      day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'
    });
    const nota = recuerdo.nota ? ' · ' + recuerdo.nota : '';

    let titulo;
    let cuerpo;
    const sugerencia = recuerdo.tipo === 'boda'
      ? 'Revisa los últimos detalles y disfruta este momento.'
      : recuerdo.tipo === 'aniversario'
        ? 'Prepara un detalle especial para celebrar.'
        : recuerdo.tipo === 'viaje'
          ? 'Comprueba tus preparativos antes de salir.'
          : 'Es momento de prepararte para esta fecha especial.';

    if (etapa === 'ahora') {
      titulo = '¡Llegó el momento! · ' + recuerdo.titulo;
      cuerpo = 'Tu evento comienza ahora. ' + sugerencia + ' · ' + tipo + ' · ' + fechaTexto + nota;
    } else if (etapa === 'ultimo') {
      titulo = '¡Falta 1 minuto! · ' + recuerdo.titulo;
      cuerpo = 'Prepárate, tu evento está por comenzar. ' + sugerencia + ' · ' + tipo + nota;
    } else {
      titulo = 'Se acerca tu momento especial · ' + recuerdo.titulo;
      cuerpo = textoMinutos(minutos) + '. ' + sugerencia + ' · ' + tipo + ' · ' + fechaTexto + nota;
    }

    const enviado = await enviarNotificacion(titulo, cuerpo,
      'amora-fecha-' + recuerdo.id + '-' + etapa);
    if (!enviado) continue;
    enviados[clave] = isoMinuto(new Date());
    total += 1;

    /* El momento exacto se celebra con campanita y confeti de pétalos. */
    if (etapa === 'ahora') celebrarAhora();
  }

  /* Se eliminan registros de avisos con más de 400 días. */
  const limite = Date.now() - 400 * 86400000;
  Object.keys(enviados).forEach((clave) => {
    const fecha = new Date(enviados[clave].replace(' ', 'T'));
    if (!Number.isNaN(fecha.getTime()) && fecha.getTime() < limite) {
      delete enviados[clave];
    }
  });

  localStorage.setItem(CLAVE_AVISOS_ENVIADOS, JSON.stringify(enviados));

  if (manual) {
    if (total > 0) {
      mostrarAviso(' ' + total + (total === 1 ? ' aviso enviado' : ' avisos enviados'), 'ok');
    } else {
      mostrarAviso('Listo, pero no hay fechas dentro de los próximos ' +
        config.minutos + ' minutos. Usa «Enviar prueba» para ver cómo llega.', 'info');
    }
  }
}

/* Igual que textoReloj pero con un lenguaje de aviso. */
function textoMinutos(minutos) {
  if (minutos <= 1) return 'Falta 1 minuto';
  if (minutos < 60) return 'Faltan ' + minutos + ' minutos';
  const horas = Math.floor(minutos / 60);
  const restante = minutos % 60;
  if (horas < 24) {
    return 'Faltan ' + horas + ' h' + (restante ? ' ' + restante + ' min' : '');
  }
  const dias = Math.floor(horas / 24);
  const horasSobrantes = horas % 24;
  return 'Faltan ' + dias + ' d ' + horasSobrantes + ' h';
}

async function alternarAvisos() {
  const config = leerConfigAvisos();
  config.activado = !config.activado;
  guardarConfigAvisos(config);
  pintarEstadoAvisos();

  if (config.activado) {
    mostrarAviso('Recordatorios activados en esta página.', 'ok');
    await revisarAvisos(true);
  } else {
    mostrarAviso('Recordatorios desactivados.', 'info');
  }
}

async function probarAviso() {
  mostrarRecordatorioEnPagina(
    'AMORA STUDIO · Aviso de prueba',
    'Así aparecerán tus recordatorios en esta misma página.'
  );
  mostrarAviso('Aviso de prueba mostrado en AMORA STUDIO.', 'ok');
}

function configurarAvisos() {
  $('btnActivarAvisos')?.addEventListener('click', alternarAvisos);
  $('btnProbarAviso')?.addEventListener('click', probarAviso);
  $('btnRevisarAvisos')?.addEventListener('click', () => revisarAvisos(true));

  $('minutosAviso')?.addEventListener('change', (evento) => {
    const config = leerConfigAvisos();
    config.minutos = [2, 5, 10, 15].includes(parseInt(evento.target.value, 10))
      ? parseInt(evento.target.value, 10)
      : 15;
    guardarConfigAvisos(config);
    pintarProximas();
    actualizarProximoAviso();
    revisarAvisos(false);
    mostrarAviso('Reloj Avisarme con ' + config.minutos + ' minutos de anticipación.', 'info');
  });

  pintarEstadoAvisos();
  actualizarProximoAviso();
}

/* Limpieza de eventos de demostración antiguos. Las pruebas ahora solo se
   ejecutan cuando la persona pulsa «Enviar prueba»; nunca se agregan fechas
   ficticias automáticamente al calendario. */
function limpiarEventosPruebaAviso() {
  try {
    const recuerdos = leerRecuerdos();
    const limpios = recuerdos.filter((recuerdo) =>
      !String(recuerdo.id).startsWith('prueba-avisos-') &&
      !/^prueba de aviso amora$/i.test(String(recuerdo.titulo || '').trim())
    );
    if (limpios.length !== recuerdos.length) {
      escribirRecuerdos(limpios);
      pintarRecuerdos();
      pintarProximas();
    }
  } catch (error) {
    console.warn('[AMORA] No se pudieron limpiar eventos de demostración:', error);
  }
}

/* ==================== MENSAJES MULTIMEDIA DE INVITADOS ================== */

let mensajes = [];
let mensajeGrabado = null;
let urlPreviaMensaje = null;
let grabacionActual = null;
const urlsMensajes = [];

function formatoDuracion(segundos) {
  const total = Math.max(0, Math.round(Number(segundos) || 0));
  const minutos = Math.floor(total / 60);
  const resto = total % 60;
  return minutos + ':' + String(resto).padStart(2, '0');
}

function formatoBytes(bytes) {
  const numero = Number(bytes) || 0;
  if (numero < 1024) return numero + ' B';
  if (numero < 1024 * 1024) return (numero / 1024).toFixed(1) + ' KB';
  return (numero / (1024 * 1024)).toFixed(1) + ' MB';
}

function fechaCorta(valor) {
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '';
  return fecha.toLocaleDateString('es-MX', {
    day: 'numeric', month: 'short', year: 'numeric'
  });
}

async function hashTexto(texto) {
  const datos = new TextEncoder().encode('collage-boda::' + texto);
  if (window.crypto && window.crypto.subtle) {
    const hash = await window.crypto.subtle.digest('SHA-256', datos);
    return Array.from(new Uint8Array(hash))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  }
  let resumen = 0;
  for (let i = 0; i < texto.length; i++) {
    resumen = ((resumen << 5) - resumen) + texto.charCodeAt(i);
    resumen |= 0;
  }
  return 'simple:' + resumen;
}

function crearReproductorMensaje(mensaje) {
  const url = URL.createObjectURL(mensaje.blob);
  urlsMensajes.push(url);

  const media = document.createElement(mensaje.tipo === 'video' ? 'video' : 'audio');
  media.controls = true;
  media.preload = 'metadata';
  media.src = url;
  if (mensaje.tipo === 'video') media.playsInline = true;
  return media;
}

function crearTarjetaMensaje(mensaje) {
  const tarjeta = document.createElement('article');
  tarjeta.className = 'mensaje-card';

  const nombre = document.createElement('h3');
  nombre.className = 'mensaje-card__nombre';
  nombre.textContent = mensaje.nombre || 'Invitado';

  const meta = document.createElement('p');
  meta.className = 'mensaje-card__meta';
  const partes = [];
  if (mensaje.relacion) partes.push(mensaje.relacion);
  if (mensaje.creada) partes.push(fechaCorta(mensaje.creada));
  if (mensaje.duracion) partes.push(formatoDuracion(mensaje.duracion));
  meta.textContent = partes.join(' · ');

  tarjeta.append(nombre, meta);

  if (mensaje.texto) {
    const texto = document.createElement('p');
    texto.className = 'mensaje-card__texto';
    texto.textContent = mensaje.texto;
    tarjeta.appendChild(texto);
  }

  tarjeta.appendChild(crearReproductorMensaje(mensaje));

  return tarjeta;
}

function pintarMensajes() {
  urlsMensajes.forEach((url) => URL.revokeObjectURL(url));
  urlsMensajes.length = 0;

  const publicados = mensajes
    .slice()
    .sort((a, b) => new Date(b.creada) - new Date(a.creada));

  const lista = $('listaMensajes');
  if (lista) {
    lista.replaceChildren(...publicados.map((mensaje) => crearTarjetaMensaje(mensaje)));
  }

  const vacio = $('mensajesVacio');
  if (vacio) vacio.hidden = publicados.length > 0;

  const contador = $('contadorMensajes');
  if (contador) {
    contador.textContent = publicados.length === 1
      ? '1 mensaje'
      : publicados.length + ' mensajes';
  }
}

async function cargarMensajes() {
  try {
    mensajes = await bdTodo('mensajes');
  } catch (error) {
    console.warn('[AMORA] No se pudieron leer los mensajes:', error);
    mensajes = [];
  }
  pintarMensajes();
}

/* ====================== ACCESO Y SESIÓN DE INVITADOS ==================== */

const CLAVE_SESION = 'collage_sesion';

function leerSesion() {
  try {
    const crudo = sessionStorage.getItem(CLAVE_SESION);
    if (!crudo) return null;
    const sesion = JSON.parse(crudo);
    if (!sesion || typeof sesion !== 'object') return null;
    return { nombre: String(sesion.nombre || '').trim().slice(0, 40) || 'Invitado' };
  } catch (error) {
    return null;
  }
}

function guardarSesion(sesion) {
  try {
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
  } catch (error) {
    console.warn('[AMORA] No se pudo guardar la sesión:', error);
  }
}

function actualizarSesionUI() {
  const chip = $('sesionChip');
  if (!chip) return;

  const sesion = leerSesion();
  if (!sesion) {
    chip.hidden = true;
    return;
  }

  chip.hidden = false;
  const saludo = $('sesionSaludo');
  if (saludo) saludo.textContent = 'Hola, ' + sesion.nombre;
}

function bloquearFondo(activo) {
  const zonas = [
    document.querySelector('.saltar'),
    $('inicio'),
    document.querySelector('.navegacion'),
    $('contenido'),
    document.querySelector('.pie'),
    $('btnVolverArriba')
  ];

  zonas.forEach((zona) => {
    if (zona) zona.inert = activo;
  });
}

function mostrarAcceso() {
  const overlay = $('accesoOverlay');
  if (!overlay) return;

  overlay.hidden = false;
  bloquearFondo(true);
  document.documentElement.classList.remove('sesion-iniciada');
  document.documentElement.classList.add('acceso-pendiente');

  const error = $('accesoError');
  if (error) error.hidden = true;

  setTimeout(() => {
    const entrada = $('accesoNombre');
    if (entrada) entrada.focus();
  }, 120);
}

function ocultarAcceso() {
  const overlay = $('accesoOverlay');
  if (!overlay) return;

  overlay.hidden = true;
  bloquearFondo(false);
  document.documentElement.classList.remove('acceso-pendiente');
  document.documentElement.classList.add('sesion-iniciada');
}

function entrarComoInvitado(nombre) {
  const limpio = String(nombre || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  guardarSesion({ nombre: limpio || 'Invitado' });

  actualizarSesionUI();
  ocultarAcceso();

  const campoMensaje = $('mensajeNombre');
  if (limpio && campoMensaje && !campoMensaje.value.trim()) {
    campoMensaje.value = limpio;
  }

  mostrarAviso(limpio ? ' Hola, ' + limpio + '. ¡Bienvenido al estudio!' : ' ¡Bienvenido al estudio!', 'ok');
}

function iniciarAcceso() {
  // La web corporativa es pública: no exige crear una sesión para explorarla.
  const sesion = leerSesion();
  if (sesion) actualizarSesionUI();
  ocultarAcceso();
}

$('formAccesoInvitado')?.addEventListener('submit', (evento) => {
  evento.preventDefault();
  entrarComoInvitado($('accesoNombre')?.value || '');
});

$('btnEntrarAnonimo')?.addEventListener('click', () => entrarComoInvitado(''));

$('btnSalirSesion')?.addEventListener('click', () => {
  try { sessionStorage.removeItem(CLAVE_SESION); } catch (error) {}

  actualizarSesionUI();

  const nombre = $('accesoNombre');
  if (nombre) nombre.value = '';

  mostrarAcceso();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

/* Mantiene el foco dentro de la portada de acceso. */
$('accesoOverlay')?.addEventListener('keydown', (evento) => {
  if (evento.key !== 'Tab') return;

  const overlay = evento.currentTarget;
  const focusables = Array.from(overlay.querySelectorAll(
    'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]'
  )).filter((elemento) => !elemento.hidden && elemento.offsetParent !== null);

  if (!focusables.length) return;

  const primero = focusables[0];
  const ultimo = focusables[focusables.length - 1];

  if (evento.shiftKey && document.activeElement === primero) {
    evento.preventDefault();
    ultimo.focus();
  } else if (!evento.shiftKey && document.activeElement === ultimo) {
    evento.preventDefault();
    primero.focus();
  }
});

/* ======================= TIENDA DE ADORNOS DE BODA ====================== */

const CLAVE_CARRITO = 'tienda_carrito';
const CLAVE_PEDIDOS = 'tienda_pedidos';
const ENVIO_FIJO = 250;
const ENVIO_GRATIS_DESDE = 2500;
const FOLIO_PREFIJO = 'CB';

const CATALOGO = [
  {
    id: 'ramo-seda',
    nombre: 'Ramo de novia «Aurelia»',
    tipo: 'Adorno exclusivo · pieza única',
    descripcion: 'Ramo de peonías y ranúnculos en seda, armado a mano. Solo se produce para bodas.',
    precio: 890,
    icono: '',
    foto: 'tienda/adorno-ramo.jpg'
  },
  {
    id: 'arco-ceremonia',
    nombre: 'Arco de ceremonia «Nube Floral»',
    tipo: 'Adorno grande de ceremonia',
    descripcion: 'Arco metálico con flores preservadas y eucalipto. Montaje en sitio incluido; pieza insignia del estudio.',
    precio: 12400,
    icono: '',
    foto: 'tienda/adorno-arco.jpg'
  },
  {
    id: 'velas-serata',
    nombre: 'Set de velas «Serata» × 12',
    tipo: 'Adorno de mesa',
    descripcion: 'Velas doradas para candelabro con cera perfumada de higo y vetiver. Exclusivas para bodas.',
    precio: 640,
    icono: '',
    foto: 'tienda/adorno-velas.jpg'
  },
  {
    id: 'centros-vina',
    nombre: 'Centros «Viñeta» (juego de 6)',
    tipo: 'Adorno de cristal',
    descripcion: 'Campanas de vidrio con base dorada para centro de mesa. Fabricadas solo para eventos.',
    precio: 1480,
    icono: '',
    foto: 'tienda/adorno-centro.jpg'
  },
  {
    id: 'luminaria-corazon',
    nombre: 'Luminaria corazón LED',
    tipo: 'Adorno de salón',
    descripcion: 'Corazón colgante de metal con luz cálida regulable. Se personaliza con el nombre de los novios.',
    precio: 760,
    icono: '',
    foto: 'tienda/adorno-luminaria.jpg'
  },
  {
    id: 'topper-ever',
    nombre: 'Topper de pastel «Ever»',
    tipo: 'Adorno de repostería',
    descripcion: 'Topper acrílico dorado con nombres caligráficos. Diseño propio del estudio, solo para bodas.',
    precio: 320,
    icono: '',
    foto: 'tienda/adorno-topper.jpg'
  }
];

function formatearMoneda(cantidad) {
  return '$' + Math.round(cantidad).toLocaleString('es-MX');
}

function leerCarrito() {
  try {
    const crudo = JSON.parse(localStorage.getItem(CLAVE_CARRITO) || '[]');
    if (!Array.isArray(crudo)) return [];
    return crudo.filter((item) =>
      item && CATALOGO.some((producto) => producto.id === item.id) &&
      Number.isFinite(item.cantidad) && item.cantidad > 0
    );
  } catch (error) {
    return [];
  }
}

function escribirCarrito(carrito) {
  localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito));
}

function leerPedidos() {
  try {
    const crudo = JSON.parse(localStorage.getItem(CLAVE_PEDIDOS) || '[]');
    return Array.isArray(crudo) ? crudo : [];
  } catch (error) {
    return [];
  }
}

function escribirPedidos(pedidos) {
  localStorage.setItem(CLAVE_PEDIDOS, JSON.stringify(pedidos));
}

function totalsCarrito(carrito) {
  const subtotal = carrito.reduce((suma, item) => {
    const producto = CATALOGO.find((p) => p.id === item.id);
    return suma + (producto ? producto.precio * item.cantidad : 0);
  }, 0);
  const envio = subtotal === 0 || subtotal >= ENVIO_GRATIS_DESDE ? 0 : ENVIO_FIJO;
  return { subtotal, envio, total: subtotal + envio };
}

/* ------------------------------- Catálogo ------------------------------- */

function pintarCatalogo(textoFiltro) {
  const rejilla = $('catalogoTienda');
  if (!rejilla) return;

  const carrito = leerCarrito();

  /* Personalización hecha desde el panel de edición (nombre, precio y
     descripción de cada producto). Si no hay cambios, se usa el original. */
  const ajustes = leerObjetoEditor(CLAVE_EDITOR_PRODUCTOS);
  const valorAjuste = (producto, campo) => {
    const valor = ajustes[producto.id + '|' + campo];
    return valor === undefined || valor === null || String(valor).trim() === ''
      ? null : valor;
  };

  /* Filtro opcional del buscador del catálogo: por nombre, tipo o
     descripción, sin acentos ni mayúsculas. */
  const filtro = normalizarTexto(textoFiltro || '');
  const productos = filtro
    ? CATALOGO.filter((producto) =>
        normalizarTexto([producto.nombre, producto.tipo, producto.descripcion].join(' '))
          .includes(filtro))
    : CATALOGO;

  const sinResultados = $('catalogoVacio');
  if (sinResultados) sinResultados.hidden = productos.length > 0 || !filtro;

  const tarjetas = productos.map((producto) => {
    const tarjeta = document.createElement('article');
    tarjeta.className = 'producto';
    tarjeta.dataset.id = producto.id;

    const marco = document.createElement('span');
    marco.className = 'producto__marco';
    const imagen = document.createElement('img');
    const nombreAjustado = valorAjuste(producto, 'nombre');
    const nombreMostrar = nombreAjustado !== null ? String(nombreAjustado) : producto.nombre;
    imagen.src = producto.foto;
    imagen.alt = nombreMostrar;
    imagen.loading = 'lazy';
    imagen.addEventListener('error', () => {
      marco.textContent = producto.icono;
      marco.classList.add('producto__marco--emoji');
    });
    marco.appendChild(imagen);

    const cuerpo = document.createElement('div');
    cuerpo.className = 'producto__cuerpo';

    const tipo = document.createElement('p');
    tipo.className = 'producto__tipo';
    tipo.textContent = producto.tipo;

    const nombre = document.createElement('h3');
    nombre.className = 'producto__nombre';
    nombre.textContent = nombreMostrar;

    const descripcion = document.createElement('p');
    descripcion.className = 'producto__desc';
    const descAjustada = valorAjuste(producto, 'descripcion');
    descripcion.textContent = descAjustada !== null ? String(descAjustada) : producto.descripcion;

    const fila = document.createElement('div');
    fila.className = 'producto__fila';

    const precio = document.createElement('p');
    precio.className = 'producto__precio';
    const precioAjustado = valorAjuste(producto, 'precio');
    precio.textContent = formatearMoneda(
      precioAjustado !== null ? (Number(precioAjustado) || 0) : producto.precio
    );

    const enCarrito = carrito.find((item) => item.id === producto.id);
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'boton boton--relleno boton--mini';
    boton.dataset.accion = 'agregar';
    boton.dataset.id = producto.id;
    boton.textContent = enCarrito
      ? ' En carrito · ' + enCarrito.cantidad
      : 'Agregar al carrito';

    fila.append(precio, boton);
    cuerpo.append(tipo, nombre, descripcion, fila);
    tarjeta.append(marco, cuerpo);

    return tarjeta;
  });

  rejilla.replaceChildren(...tarjetas);

  /* Las fotos personalizadas del catálogo vuelven a aplicarse tras cada
     repintado (el buscador y el carrito redibujan las tarjetas). */
  aplicarImagenesEditor();

  /* Las tarjetas nuevas se suman al revelado al hacer scroll. */
  activarRevelaciones();
}

/* Quita acentos y deja minúsculas para que la búsqueda sea indulgente. */
function normalizarTexto(texto) {
  return texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

let relojFiltroTienda = null;

function inicializarBuscadorTienda() {
  const entrada = $('buscadorTienda');
  if (!entrada) return;

  entrada.addEventListener('input', () => {
    clearTimeout(relojFiltroTienda);
    relojFiltroTienda = setTimeout(() => pintarCatalogo(entrada.value.trim()), 180);
  });

  entrada.addEventListener('search', () => pintarCatalogo(entrada.value.trim()));
}

function agregarAlCarrito(id) {
  const producto = CATALOGO.find((p) => p.id === id);
  if (!producto) return;

  const carrito = leerCarrito();
  const existente = carrito.find((item) => item.id === id);
  if (existente) {
    if (existente.cantidad >= 20) {
      mostrarAviso('Máximo 20 piezas por adorno. Escríbenos para pedidos grandes.', 'alerta');
      return;
    }
    existente.cantidad += 1;
  } else {
    carrito.push({ id, cantidad: 1 });
  }

  escribirCarrito(carrito);
  pintarCatalogo();
  pintarCarrito();
  abrirCarrito(false);
  mostrarAviso(' ' + producto.nombre + ' agregado al carrito', 'ok');
}

function cambiarCantidad(id, delta) {
  let carrito = leerCarrito();
  const existente = carrito.find((item) => item.id === id);
  if (!existente) return;

  existente.cantidad += delta;
  if (existente.cantidad <= 0) {
    carrito = carrito.filter((item) => item.id !== id);
  }

  escribirCarrito(carrito);
  pintarCatalogo();
  pintarCarrito();
}

function vaciarCarrito() {
  const carrito = leerCarrito();
  if (!carrito.length) return;

  escribirCarrito([]);
  pintarCatalogo();
  pintarCarrito();
  mostrarAviso(' Carrito vacío', 'info');
}

/* ------------------------- Render del carrito --------------------------- */

function crearFilaCarrito(item) {
  const producto = CATALOGO.find((p) => p.id === item.id);
  if (!producto) return null;

  const fila = document.createElement('li');
  fila.className = 'carrito__item';

  const icono = document.createElement('span');
  icono.className = 'carrito__icono';
  icono.textContent = producto.icono;

  const cuerpo = document.createElement('span');
  cuerpo.className = 'carrito__item-cuerpo';

  const nombre = document.createElement('strong');
  nombre.textContent = producto.nombre;

  const precio = document.createElement('span');
  precio.className = 'carrito__item-precio';
  precio.textContent = formatearMoneda(producto.precio * item.cantidad) +
    ' · ' + producto.precio.toLocaleString('es-MX') + ' c/u';

  cuerpo.append(nombre, precio);

  const controles = document.createElement('span');
  controles.className = 'carrito__controles';

  const menos = document.createElement('button');
  menos.type = 'button';
  menos.className = 'carrito__casilla';
  menos.dataset.accion = 'menos';
  menos.dataset.id = item.id;
  menos.setAttribute('aria-label', 'Quitar una pieza de ' + producto.nombre);
  menos.textContent = '−';

  const cantidad = document.createElement('span');
  cantidad.className = 'carrito__cantidad';
  cantidad.textContent = String(item.cantidad);

  const mas = document.createElement('button');
  mas.type = 'button';
  mas.className = 'carrito__casilla';
  mas.dataset.accion = 'mas';
  mas.dataset.id = item.id;
  mas.setAttribute('aria-label', 'Agregar una pieza de ' + producto.nombre);
  mas.textContent = '+';

  controles.append(menos, cantidad, mas);
  fila.append(icono, cuerpo, controles);

  return fila;
}

function pintarCarrito() {
  const carrito = leerCarrito();
  const lista = $('listaCarrito');
  const vacio = $('carritoVacio');
  const zonaPedidos = $('zonaPedidos');

  if (lista) {
    const filas = carrito.map(crearFilaCarrito).filter(Boolean);
    lista.replaceChildren(...filas);
  }
  if (vacio) vacio.hidden = carrito.length > 0;

  const { subtotal, envio, total } = totalsCarrito(carrito);

  if ($('carritoSubtotal')) $('carritoSubtotal').textContent = formatearMoneda(subtotal);
  if ($('carritoEnvio')) {
    $('carritoEnvio').textContent = envio === 0 ? 'Gratis' : formatearMoneda(envio);
  }
  if ($('carritoTotal')) $('carritoTotal').textContent = formatearMoneda(total);

  const notaEnvio = $('notaEnvio');
  if (notaEnvio) {
    notaEnvio.textContent = subtotal >= ENVIO_GRATIS_DESDE
      ? '✓ Envío gratis (pedido desde ' +
        formatearMoneda(ENVIO_GRATIS_DESDE) + ').'
      : 'Envío gratis a partir de ' + formatearMoneda(ENVIO_GRATIS_DESDE) + '.';
  }

  const piezas = carrito.reduce((suma, item) => suma + item.cantidad, 0);
  if ($('tiendaResumen')) {
    $('tiendaResumen').textContent = piezas === 1
      ? '1 adorno en el carrito'
      : piezas + ' adornos en el carrito';
  }

  const botonFlotante = $('btnCarritoFlotante');
  const cuentaFlotante = $('btnCuentaCarrito');
  if (botonFlotante && cuentaFlotante) {
    cuentaFlotante.textContent = String(piezas);
    botonFlotante.hidden = piezas === 0;
  }

  const finalizar = $('btnFinalizarCompra');
  if (finalizar) finalizar.disabled = carrito.length === 0;

  /* Historial de pedidos. */
  const pedidos = leerPedidos();
  if (zonaPedidos) {
    zonaPedidos.hidden = pedidos.length === 0;
    const ultimo = pedidos[pedidos.length - 1];
    if (ultimo) $('ultimoPedido')?.replaceChildren(crearTarjetaPedido(ultimo, true));
  }

  pintarHistorial(pedidos);
}

function crearTarjetaPedido(pedido, resumen) {
  const tarjeta = document.createElement('article');
  tarjeta.className = 'pedido' + (pedido.enProceso ? ' pedido--proceso' : '');

  const cabecera = document.createElement('header');
  cabecera.className = 'pedido__cabecera';

  const folio = document.createElement('strong');
  folio.className = 'pedido__folio';
  folio.textContent = 'Pedido ' + pedido.folio;

  const estado = document.createElement('span');
  estado.className = 'badge-aviso ' +
    (pedido.enProceso ? 'badge-aviso--pendiente' : 'badge-aviso--ok');
  estado.textContent = pedido.enProceso ? 'Registrando demostración…' : pedido.estado;

  cabecera.append(folio, estado);
  tarjeta.appendChild(cabecera);

  if (!pedido.enProceso) {
    const fecha = document.createElement('p');
    fecha.className = 'pedido__fecha';
    fecha.textContent = pedido.fechaLegible;

    const piezas = document.createElement('p');
    piezas.className = 'pedido__piezas';
    piezas.textContent = pedido.items.map((item) =>
      item.cantidad + ' × ' + item.nombre).join(' · ');

    const total = document.createElement('p');
    total.className = 'pedido__total';
    total.textContent = 'Total de demostración: ' + formatearMoneda(pedido.total) +
      ' · Envío: ' + (pedido.envio === 0 ? 'gratis' : formatearMoneda(pedido.envio));

    tarjeta.append(fecha, piezas, total);
  }

  if (resumen) {
    tarjeta.classList.add('pedido--resumen');
  }

  return tarjeta;
}

function pintarHistorial(pedidos) {
  const contenedor = $('historialPedidos');
  if (!contenedor) return;

  const tarjetas = pedidos
    .slice()
    .reverse()
    .map((pedido) => crearTarjetaPedido(pedido, false));

  contenedor.replaceChildren(...tarjetas);
}

/* ------------------------- Checkout simulado ---------------------------- */

let pagoEnProceso = null;

function finalizarCompra() {
  const carrito = leerCarrito();
  if (!carrito.length || pagoEnProceso) return;

  const { subtotal, envio, total } = totalsCarrito(carrito);

  pagoEnProceso = true;

  const boton = $('btnFinalizarCompra');
  boton.disabled = true;
  boton.textContent = 'Registrando pedido de prueba…';

  const folio = FOLIO_PREFIJO + '-' + new Date().getFullYear() + '-' +
    String(Date.now()).slice(-6);

  const pedido = {
    folio,
    fecha: new Date().toISOString(),
    fechaLegible: new Date().toLocaleString('es-MX', {
      day: 'numeric', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    }),
    items: carrito.map((item) => {
      const producto = CATALOGO.find((p) => p.id === item.id);
      return { id: item.id, nombre: producto.nombre, cantidad: item.cantidad,
               precio: producto.precio };
    }),
    subtotal,
    envio,
    total,
    estado: 'Pedido de demostración registrado',
    enProceso: true
  };

  const pedidos = leerPedidos();
  pedidos.push(pedido);
  escribirPedidos(pedidos);
  pintarCarrito();

  /* Simulación del gateway de pago: 1.9 s de espera y confirmación. */
  setTimeout(() => {
    pagoEnProceso = null;

    const pedidosActuales = leerPedidos();
    const guardado = pedidosActuales[pedidosActuales.length - 1];
    if (guardado && guardado.folio === folio) {
      guardado.enProceso = false;
      escribirPedidos(pedidosActuales);
    }

    escribirCarrito([]);
    pintarCatalogo();
    pintarCarrito();

    const boton = $('btnFinalizarCompra');
    if (boton) {
      boton.disabled = leerCarrito().length === 0;
      boton.textContent = 'Registrar pedido de prueba';
    }

    mostrarAviso('✓ Pedido de demostración ' + folio +
      ' registrado en este navegador. No se realizó ningún cobro.', 'ok');
  }, 1900);
}

/* ------------------------- Apertura del carrito ------------------------- */

function abrirCarrito(foco) {
  const panel = $('panelCarrito');
  const cortina = $('carritoCortina');
  if (!panel) return;
  panel.hidden = false;
  if (cortina) cortina.hidden = false;
  document.body.classList.add('sin-scroll');
  pintarCarrito();
  if (foco !== false) $('btnCerrarCarrito')?.focus();
}

function cerrarCarrito() {
  const panel = $('panelCarrito');
  const cortina = $('carritoCortina');
  if (!panel) return;
  panel.hidden = true;
  if (cortina) cortina.hidden = true;
  document.body.classList.remove('sin-scroll');
}

$('catalogoTienda')?.addEventListener('click', (evento) => {
  const boton = evento.target.closest('button[data-accion="agregar"]');
  if (boton) agregarAlCarrito(boton.dataset.id);
});

$('listaCarrito')?.addEventListener('click', (evento) => {
  const boton = evento.target.closest('button[data-accion]');
  if (!boton) return;
  cambiarCantidad(boton.dataset.id, boton.dataset.accion === 'mas' ? 1 : -1);
});

$('btnAbrirCarrito')?.addEventListener('click', () => abrirCarrito());
$('btnCarritoFlotante')?.addEventListener('click', () => abrirCarrito());
$('btnCerrarCarrito')?.addEventListener('click', cerrarCarrito);
$('carritoCortina')?.addEventListener('click', cerrarCarrito);
$('btnFinalizarCompra')?.addEventListener('click', finalizarCompra);
$('btnVaciarCarrito')?.addEventListener('click', () => {
  const carrito = leerCarrito();
  if (!carrito.length) {
    mostrarAviso('El carrito ya está vacío.', 'info');
    return;
  }

  /* Borrado directo, sin diálogo del navegador. */
  vaciarCarrito();
});
$('btnVerHistorial')?.addEventListener('click', () => {
  const historial = $('historialPedidos');
  if (historial) historial.hidden = !historial.hidden;
});

document.addEventListener('keydown', (evento) => {
  if (evento.key === 'Escape' && $('panelCarrito') && !$('panelCarrito').hidden) {
    cerrarCarrito();
  }
});

/* ==================== CARTA DE INVITACIÓN OFICIAL ======================= */

const CLAVE_CARTA = 'carta_boda_datos';

function leerDatosCarta() {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE_CARTA) || 'null');
    return datos && typeof datos === 'object' ? datos : null;
  } catch (error) {
    return null;
  }
}

/* Busca en el libro de fechas el aniversario o boda más próximo para
   autocompletar la fecha del evento. */
function fechaNoDistanteAutocompletada() {
  const evento = leerRecuerdos()
    .map((recuerdo) => ({ recuerdo, fecha: proximaOcurrencia(recuerdo) }))
    .filter((item) => item.fecha)
    .sort((a, b) => a.fecha - b.fecha)[0];

  if (!evento || Number.isNaN(evento.fecha.getTime())) return '';

  const objetivo = fechaCompleta(evento.recuerdo);
  const iso = objetivo.getFullYear() + '-' +
    String(objetivo.getMonth() + 1).padStart(2, '0') + '-' +
    String(objetivo.getDate()).padStart(2, '0');
  return iso;
}

function construirTextoCarta(datos) {
  const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
                 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const fecha = new Date(datos.fecha + 'T' + (datos.hora || '17:00'));

  let fechaTexto = 'día por confirmar';
  if (!Number.isNaN(fecha.getTime())) {
    fechaTexto = fecha.getDate() + ' de ' + meses[fecha.getMonth()] +
      ' del ' + fecha.getFullYear();
  }
  const horaTexto = datos.hora || '17:00';
  const lugar = datos.lugar || 'por confirmar';

  const diriges = datos.invitado
    ? 'Estimada familia ' + datos.invitado + ':'
    : 'Estimado invitado:';

  return {
    dirige: diriges,
    cuerpo:
      'Con la bendición de nuestras familias y mucha ilusión, tenemos el honor de ' +
      'invitarte a celebrar nuestra boda. Será el ' + fechaTexto + ' a las ' + horaTexto +
      ' h, en ' + lugar + '. Tu presencia es el mejor regalo que podemos recibir: ' +
      'queremos compartir contigo este momento y guardar cada instante en nuestro ' +
      'álbum AMORA.',
    detalle: fechaTexto + ' · ' + horaTexto + ' h · ' + lugar,
    firma: 'Con cariño, ' + (datos.novios || 'los novios')
  };
}

function pintarCarta(datos) {
  const texto = construirTextoCarta(datos);

  $('cartaTitulo').textContent = datos.novios || 'Los novios';
  if ($('cartaDirige')) $('cartaDirige').textContent = texto.dirige;
  $('cartaCuerpo').textContent = texto.cuerpo;
  $('cartaDetalle').textContent = texto.detalle;
  $('cartaFirma').textContent = texto.firma;
}

function generarCarta() {
  const error = $('cartaError');
  const novios = $('cartaNovios').value.trim();
  const invitado = $('cartaInvitado').value.trim();
  const lugar = $('cartaLugar').value.trim();
  let fecha = $('cartaFecha').value;

  if (!novios) {
    error.textContent = 'Escribe los nombres de los novios, por ejemplo «Valentina y Sebastián».';
    error.hidden = false;
    return;
  }

  error.hidden = true;

  /* Fecha: usa la escrita o el aniversario próximo del libro de fechas. */
  if (!fecha || Number.isNaN(fechaLocal(fecha).getTime())) {
    fecha = fechaNoDistanteAutocompletada();
  }

  const datos = {
    novios: novios,
    invitado: invitado,
    fecha: fecha,
    hora: ($('cartaHora') && $('cartaHora').value) || '17:00',
    lugar: lugar
  };

  try {
    localStorage.setItem(CLAVE_CARTA, JSON.stringify(datos));
  } catch (e) { /* sin problema si no se puede guardar */ }

  pintarCarta(datos);
  aplicarEstiloCarta();
  mostrarAviso('✉ Carta generada. Puedes descargarla, copiarla o imprimirla.', 'ok');
  celebrarCarta();
}

/* ---------- Momento de ceremonia al generar la carta ----------
   La hoja se despliega como un sobre, un sello se estampa encima,
   una cinta de luz barre el papel y pétalos caen sobre la sección. */

let limpiezaCelebracionCarta = null;

function celebrarCarta() {
  const tarjeta = $('cartaTarjeta');
  const seccion = $('carta');
  if (!tarjeta) return;

  /* Reinicia la animación aunque ya se haya celebrado antes. */
  tarjeta.classList.remove('carta--generando');
  void tarjeta.offsetWidth;
  tarjeta.classList.add('carta--generando');

  if (limpiezaCelebracionCarta) clearTimeout(limpiezaCelebracionCarta);
  limpiezaCelebracionCarta = setTimeout(() => {
    tarjeta.classList.remove('carta--generando');
  }, 4200);

  /* Lluvia de pétalos: se limpia sola al terminar. */
  const limpiezaLluvia = document.getElementById('lluviaCarta');
  if (limpiezaLluvia) limpiezaLluvia.remove();

  if (!seccion) return;
  seccion.classList.add('seccionCartaCelebra');

  const lluvia = document.createElement('div');
  lluvia.className = 'lluvia-cartas';
  lluvia.id = 'lluviaCarta';

  for (let i = 0; i < 16; i++) {
    const petalo = document.createElement('span');
    petalo.className = 'petalo-carta' + (i % 3 === 1 ? ' petalo-carta--oro' : '');

    const tamano = 10 + Math.random() * 14;
    petalo.style.left = (4 + Math.random() * 92).toFixed(1) + '%';
    petalo.style.width = tamano.toFixed(1) + 'px';
    petalo.style.height = (tamano * .8).toFixed(1) + 'px';
    petalo.style.setProperty('--retraso', (Math.random() * 1.6).toFixed(2) + 's');
    petalo.style.setProperty('--duracion', (3.2 + Math.random() * 2.4).toFixed(2) + 's');
    petalo.style.setProperty('--deriva', Math.round(Math.random() * 140 - 70) + 'px');
    petalo.style.setProperty('--giro', Math.round(Math.random() * 420 - 160) + 'deg');
    lluvia.appendChild(petalo);
  }

  seccion.appendChild(lluvia);
  setTimeout(() => {
    lluvia.remove();
    seccion.classList.remove('seccionCartaCelebra');
  }, 6400);
}

function textoPlanoCarta(datos) {
  const texto = construirTextoCarta(datos);
  return 'AMORA STUDIO\n\n' + texto.dirige + '\n\n' + texto.cuerpo +
    '\n\n' + texto.detalle + '\n\n' + texto.firma +
    '\n\n— Producción y decoración · AMORA STUDIO';
}

$('btnGenerarCarta')?.addEventListener('click', generarCarta);

$('btnDescargarCarta')?.addEventListener('click', () => {
  const datos = leerDatosCarta();
  if (!datos) {
    mostrarAviso('Genera primero tu carta.', 'alerta');
    return;
  }

  const enlace = document.createElement('a');
  const texto = textoPlanoCarta(datos);
  enlace.href = URL.createObjectURL(new Blob([texto], { type: 'text/plain;charset=utf-8' }));
  enlace.download = 'Carta de invitación · ' + datos.novios.replace(/[^\p{L}&\s]/gu, '') + '.txt';
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  mostrarAviso('⬇ Carta descargada', 'ok');
});

/* Colores de impresión por paleta (la ventana de impresión no hereda el CSS
   de la página, así que se le llevan los colores elegidos). */
const COLORES_IMPRESION = {
  oro:       { acento: '#a94f6b', suave: '#d9be8c', oscuro: '#8f6d28', tinta: '#46393f', papel: '#faf5ef', caja: 'linear-gradient(180deg,#fffdf9,#fdf6ee)' },
  champagne: { acento: '#9a7b4f', suave: '#eadfb8', oscuro: '#8a6d1f', tinta: '#4a4136', papel: '#f9f6ef', caja: 'linear-gradient(180deg,#ffffff,#fbf7ee)' },
  rosa:      { acento: '#b0576f', suave: '#ecccd3', oscuro: '#96616d', tinta: '#4b3a41', papel: '#fdf5f7', caja: 'linear-gradient(180deg,#fff8fa,#fdeef3)' },
  olivo:     { acento: '#6f7f4a', suave: '#ccd6b2', oscuro: '#5f7038', tinta: '#3d452f', papel: '#f4f5ee', caja: 'linear-gradient(180deg,#f7f8f2,#eef1e5)' },
  azul:      { acento: '#3f5f7a', suave: '#d3dfe9', oscuro: '#6a8299', tinta: '#2f3a44', papel: '#f2f5f8', caja: 'linear-gradient(180deg,#f8fafc,#eef3f7)' },
  vino:      { acento: '#7d2233', suave: '#ddc79a', oscuro: '#7a4a2a', tinta: '#402a2e', papel: '#faf3f0', caja: 'linear-gradient(180deg,#fdf9f6,#f8ede8)' },
  negro:     { acento: '#1f1f1f', suave: '#d2d2d2', oscuro: '#5a5a5a', tinta: '#1f1f1f', papel: '#f4f4f5', caja: 'linear-gradient(180deg,#ffffff,#f4f4f5)' }
};

const FUENTES_IMPRESION = {
  georgia: "Arial, Helvetica, sans-serif",
  palatino: "Arial, Helvetica, sans-serif",
  times: "Arial, Helvetica, sans-serif",
  moderna: "Arial, Helvetica, sans-serif"
};

function textoImpreso(sel, defecto) {
  const elemento = document.querySelector(sel);
  const texto = elemento ? elemento.textContent.replace(/\s+/g, ' ').trim() : '';
  return texto || defecto;
}

$('btnImprimirCarta')?.addEventListener('click', () => {
  const datos = leerDatosCarta();
  if (!datos) {
    mostrarAviso('Genera primero tu carta.', 'alerta');
    return;
  }

  const texto = construirTextoCarta(datos);
  const estilo = leerEstiloCarta();
  const colores = COLORES_IMPRESION[estilo.paleta] || COLORES_IMPRESION.oro;
  const fuente = FUENTES_IMPRESION[estilo.tipografia] || FUENTES_IMPRESION.georgia;
  const glifos = ORNAMENTOS_CARTA[estilo.ornamento] || ORNAMENTOS_CARTA.lunaria;
  const noche = estilo.papel === 'noche';

  const tinta = noche ? '#f2e9e4' : colores.tinta;
  const fondo = noche ? '#1c1720' : colores.papel;
  const cajaPapel = noche ? 'linear-gradient(180deg,#26202a,#14101a)' : colores.caja;
  const acento = noche ? '#e8cdad' : colores.acento;
  const oscuro = noche ? '#e0c894' : colores.oscuro;
  const suave = noche ? 'rgba(217,190,140,.55)' : colores.suave;

  /* Marco elegido en el panel  Carta */
  let marcoCss = '';
  if (estilo.marco === 'doble') {
    marcoCss = 'border:1px solid ' + suave + ';outline:1px solid ' + suave + ';outline-offset:5px;';
  } else if (estilo.marco === 'liso') {
    marcoCss = 'border:2px solid ' + suave + ';';
  }

  const monograma = (String(estilo.monograma || 'A').trim().slice(0, 2) || 'A').toUpperCase();

  const convite = textoImpreso('#cartaTarjeta .carta__convite', 'Nuestra boda');
  const lineaBendicion = textoImpreso('#cartaTarjeta .carta__linea', 'Con la bendición de nuestras familias');
  const pieEstudio = textoImpreso('#cartaTarjeta .carta__estudio', 'Producción y decoración · AMORA STUDIO');

  const esquinas = glifos.map((glifo, indice) =>
    glifo ? '<span class="esquina ' + ['no', 'ne', 'so', 'se'][indice] + '">' + glifo + '</span>' : ''
  ).join('');

  const ventana = window.open('', '_blank', 'width=640,height=840');
  if (!ventana) {
    mostrarAviso('El navegador bloqueó la ventana de impresión.', 'alerta');
    return;
  }

  ventana.document.write(
    '<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8">' +
    '<title>Carta de invitación</title>' +
    '<style>body{font-family:' + fuente + ';color:' + tinta + ';' +
    'background:' + fondo + ';padding:44px 24px;margin:0}' +
    '.humeda{max-width:620px;margin:auto;background:' + cajaPapel + ';' +
    marcoCss +
    'padding:54px 46px 30px;text-align:center;position:relative}' +
    '.sello{width:46px;height:46px;margin:-70px auto 26px;background:radial-gradient(circle at 34% 30%,#d98ba0,' +
    acento + ' 55%);color:#fff7f0;border-radius:50%;border:2px solid rgba(255,255,255,.5);' +
    'box-shadow:0 6px 14px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;' +
    'font-size:1.3rem;font-style:italic}' +
    '.convite{font-size:.62rem;letter-spacing:.5em;text-transform:uppercase;color:' + acento + ';margin:0 0 6px}' +
    '.linea{font-size:.72rem;letter-spacing:.26em;text-transform:uppercase;color:' + oscuro + ';margin:0 0 16px}' +
    'h1{font-family:' + fuente + ';color:' + acento + ';font-weight:400;font-style:italic;' +
    'text-align:center;font-size:2.1rem;margin:0 0 10px}' +
    'p{text-align:center;margin:12px 0;line-height:1.85}' +
    '.texto{font-size:.95rem;color:' + tinta + '}' +
    '.divisor{display:flex;align-items:center;gap:12px;max-width:300px;margin:18px auto}' +
    '.divisor span:first-child,.divisor span:last-child{flex:1;height:1px;background:linear-gradient(90deg,transparent,' +
    suave + ',' + oscuro + ',transparent)}' +
    '.divisor b{color:' + acento + ';font-weight:400}' +
    '.detalle{font-size:.84rem;letter-spacing:.12em;text-transform:uppercase;color:' + acento + ';font-style:italic}' +
    '.firma{font-family:' + fuente + ';font-style:italic;font-size:1.2rem;color:' + tinta + ';margin-top:20px}' +
    '.pie{margin-top:22px;padding-top:12px;border-top:1px dotted ' + suave + ';font-size:.68rem;' +
    'letter-spacing:.2em;text-transform:uppercase;color:' + oscuro + '}' +
    '.esquina{position:absolute;color:' + oscuro + ';font-size:.9rem;opacity:.75}' +
    '.no{top:22px;left:24px}.ne{top:22px;right:24px}.so{bottom:22px;left:24px}.se{bottom:22px;right:24px}' +
    '.qr{margin-top:20px;padding-top:16px;border-top:1px dotted ' + suave + '}' +
    '.qr svg{background:#fff;padding:8px;border:1px solid ' + suave + ';border-radius:8px}' +
    '.qrpie{font-size:.6rem;letter-spacing:.16em;text-transform:uppercase;color:' + oscuro + ';margin:9px 0 0}' +
    '.qrdestino{margin:7px 0 0;font-size:.66rem;letter-spacing:.05em;color:' + tinta + ';word-break:break-all;opacity:.85}' +
    '.qrlocal{max-width:340px;margin:10px auto 0;padding:8px 10px;background:#fdf1e3;' +
    'border-left:3px solid #d98a3c;color:#7a5222;font-size:.7rem;line-height:1.5;text-align:left}' +
    '@media print{body{background:#fff;padding:0}.humeda{box-shadow:none}}</style></head><body>' +
    '<div class="humeda">' +
    '<p class="sello">' + monograma + '</p>' +
    '<p class="convite">' + convite + '</p>' +
    '<p class="linea">' + lineaBendicion + '</p>' +
    '<h1>' + (datos.novios || 'Nuestra boda') + '</h1>' +
    '<p class="texto">' + texto.dirige + '</p><p class="texto">' + texto.cuerpo + '</p>' +
    '<div class="divisor"><span></span><b>✦</b><span></span></div>' +
    '<p class="detalle">' + texto.detalle + '</p><p class="firma">' + texto.firma + '</p>' +
    '<p class="pie">— ' + pieEstudio + '</p>' +
    esquinas +
    '</div></body></html>'
  );
  ventana.document.close();
  ventana.focus();
  ventana.print();
});

/* Preenchido inicial: recupera la última carta y los nombres de la sesión. */
function precargarCarta() {
  let datos = leerDatosCarta();
  if (!datos) {
    /* Sin datos guardados se precarga la invitación demo para que la carta
       y el QR aparezcan siempre. El usuario puede cambiarla con el formulario
       y pulsar «Generar carta» para reemplazarla. */
    datos = {
      novios: 'Valentina & Sebastián',
      invitado: '',
      fecha: '2026-11-20',
      hora: '17:00',
      lugar: 'Jardín Los Álamos, Cuernavaca'
    };
    try { localStorage.setItem(CLAVE_CARTA, JSON.stringify(datos)); } catch (error) {}
  }
  $('cartaNovios').value = datos.novios || '';
  $('cartaInvitado').value = datos.invitado || '';
  $('cartaFecha').value = datos.fecha || '';
  if ($('cartaHora')) $('cartaHora').value = datos.hora || '17:00';
  $('cartaLugar').value = datos.lugar || '';
  pintarCarta(datos);
}

/* ==================== NAVEGACIÓN ACTIVA Y PROGRESO ==================== */

const enlacesNavegacion = Array.from(document.querySelectorAll('.navegacion a[href^="#"]'));
const seccionesNavegacion = enlacesNavegacion
  .map((enlace) => document.querySelector(enlace.getAttribute('href')))
  .filter(Boolean);

let marcoNavegacion = null;

function actualizarNavegacion() {
  const desplazamiento = window.scrollY || window.pageYOffset || 0;
  const limite = desplazamiento + 140;
  let activa = null;

  seccionesNavegacion.forEach((seccion) => {
    const posicion = seccion.getBoundingClientRect().top + desplazamiento;
    if (posicion <= limite) activa = seccion;
  });

  enlacesNavegacion.forEach((enlace) => {
    const esActiva = !!activa && enlace.getAttribute('href') === '#' + activa.id;
    enlace.classList.toggle('activo', esActiva);
    if (esActiva) enlace.setAttribute('aria-current', 'location');
    else enlace.removeAttribute('aria-current');
  });

  const barra = $('progresoLectura');
  if (barra) {
    const alto = document.documentElement.scrollHeight - window.innerHeight;
    const porcentaje = alto > 0
      ? Math.min(100, Math.max(0, (desplazamiento / alto) * 100))
      : 0;
    barra.style.width = porcentaje + '%';
  }

  const volver = $('btnVolverArriba');
  if (volver) volver.hidden = desplazamiento < 600;
}

function programarNavegacion() {
  if (marcoNavegacion) return;
  marcoNavegacion = requestAnimationFrame(() => {
    marcoNavegacion = null;
    actualizarNavegacion();
  });
}

window.addEventListener('scroll', programarNavegacion, { passive: true });
window.addEventListener('resize', programarNavegacion);

$('btnVolverArriba')?.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

/* ------------------------- Grabación de audio/video ---------------------- */

function soportaGrabacion() {
  return !!(navigator.mediaDevices &&
            navigator.mediaDevices.getUserMedia &&
            window.MediaRecorder);
}

function marcarBotonesGrabando(tipo) {
  const audio = $('btnGrabarAudio');
  const video = $('btnGrabarVideo');
  if (!audio || !video) return;

  audio.classList.toggle('grabando', tipo === 'audio');
  video.classList.toggle('grabando', tipo === 'video');
  audio.textContent = tipo === 'audio' ? 'Detener Detener audio' : ' Grabar audio';
  video.textContent = tipo === 'video' ? 'Detener Detener video' : ' Grabar video';
  audio.disabled = tipo === 'video';
  video.disabled = tipo === 'audio';
}

function restaurarBotonesGrabacion() {
  const audio = $('btnGrabarAudio');
  const video = $('btnGrabarVideo');
  if (!audio || !video) return;

  audio.classList.remove('grabando');
  video.classList.remove('grabando');
  audio.textContent = ' Grabar audio';
  video.textContent = ' Grabar video';
  audio.disabled = false;
  video.disabled = false;
}

function mostrarPreviaMensaje() {
  if (!mensajeGrabado) return;

  if (urlPreviaMensaje) {
    URL.revokeObjectURL(urlPreviaMensaje);
    urlPreviaMensaje = null;
  }

  const contenedor = $('previaMensaje');
  if (!contenedor) return;
  contenedor.replaceChildren();

  const media = document.createElement(mensajeGrabado.tipo === 'video' ? 'video' : 'audio');
  media.controls = true;
  media.preload = 'metadata';
  urlPreviaMensaje = URL.createObjectURL(mensajeGrabado.blob);
  media.src = urlPreviaMensaje;

  const info = document.createElement('p');
  info.className = 'grabadora__archivo';
  info.textContent = (mensajeGrabado.tipo === 'video' ? ' ' : ' ') +
    mensajeGrabado.nombre + ' · ' + formatoBytes(mensajeGrabado.tamano) +
    (mensajeGrabado.duracion ? ' · ' + formatoDuracion(mensajeGrabado.duracion) : '');

  contenedor.append(media, info);
  $('btnDescartarGrabacion').hidden = false;
  $('estadoGrabacion').textContent = 'Archivo listo para enviar.';
}

function limpiarArchivoMensaje() {
  const grabacion = grabacionActual;
  if (grabacion) {
    grabacionActual = null;
    clearInterval(grabacion.reloj);
    try { grabacion.stream.getTracks().forEach((pista) => pista.stop()); } catch (e) {}
    try {
      if (grabacion.grabador.state !== 'inactive') grabacion.grabador.stop();
    } catch (e) {}
  }

  restaurarBotonesGrabacion();

  if (urlPreviaMensaje) {
    URL.revokeObjectURL(urlPreviaMensaje);
    urlPreviaMensaje = null;
  }

  $('previaMensaje')?.replaceChildren();

  const video = $('videoPrevia');
  if (video) {
    video.srcObject = null;
    video.hidden = true;
  }

  const descartar = $('btnDescartarGrabacion');
  if (descartar) descartar.hidden = true;

  mensajeGrabado = null;

  const estado = $('estadoGrabacion');
  if (estado) {
    estado.textContent = 'Sin archivo adjunto. Puedes grabar audio, video (máx. 30 s) o subir un archivo de hasta 25 MB.';
  }
}

function finalizarGrabacion(grabacion) {
  if (!grabacion || grabacionActual !== grabacion) return;

  grabacionActual = null;
  clearInterval(grabacion.reloj);

  try { grabacion.stream.getTracks().forEach((pista) => pista.stop()); } catch (e) {}

  const video = $('videoPrevia');
  if (video) {
    video.srcObject = null;
    video.hidden = true;
  }

  restaurarBotonesGrabacion();

  const tipoMime = grabacion.mime ||
    (grabacion.tipo === 'video' ? 'video/webm' : 'audio/webm');
  const blob = new Blob(grabacion.trozos, { type: tipoMime });

  if (!grabacion.trozos.length || blob.size === 0) {
    $('estadoGrabacion').textContent = 'No se grabó ningún archivo. Inténtalo de nuevo.';
    mostrarAviso('La grabación quedó vacía.', 'alerta');
    return;
  }

  mensajeGrabado = {
    blob: blob,
    tipo: grabacion.tipo,
    mime: blob.type,
    duracion: grabacion.segundos,
    tamano: blob.size,
    nombre: grabacion.tipo === 'video' ? 'Video grabado' : 'Audio grabado'
  };

  mostrarPreviaMensaje();
}

function detenerGrabacion() {
  const grabacion = grabacionActual;
  if (!grabacion) return;

  clearInterval(grabacion.reloj);
  $('estadoGrabacion').textContent = 'Procesando la grabación…';

  try {
    if (grabacion.grabador.state !== 'inactive') {
      grabacion.grabador.stop();
    } else {
      finalizarGrabacion(grabacion);
    }
  } catch (error) {
    console.warn('[AMORA] No se pudo detener la grabación:', error);
    finalizarGrabacion(grabacion);
  }
}

async function iniciarGrabacion(tipo) {
  if (grabacionActual) {
    mostrarAviso('Detén la grabación actual antes de empezar otra.', 'info');
    return;
  }

  if (!soportaGrabacion()) {
    mostrarAviso('Este navegador no permite grabar. Usa «Subir archivo».', 'alerta');
    return;
  }

  if (mensajeGrabado) {
    /* Reemplazo directo, sin diálogo: se avisa con el aviso flotante. */
    limpiarArchivoMensaje();
    mostrarAviso(' Se reemplazó el archivo anterior.', 'info');
  }

  const restricciones = tipo === 'video'
    ? { audio: true, video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' } }
    : { audio: true };

  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia(restricciones);
  } catch (error) {
    console.warn('[AMORA] Permiso de cámara/micrófono denegado:', error);
    const texto = error && error.name === 'NotAllowedError'
      ? 'No se concedió permiso para usar la cámara o el micrófono.'
      : 'No se pudo acceder a la cámara o al micrófono.';
    mostrarAviso(texto + ' También puedes subir un archivo.', 'alerta');
    return;
  }

  const opcionesMime = tipo === 'video'
    ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']
    : ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];

  let mime = '';
  for (const opcion of opcionesMime) {
    try {
      if (MediaRecorder.isTypeSupported(opcion)) { mime = opcion; break; }
    } catch (error) { /* se prueba la siguiente */ }
  }

  let grabador;
  try {
    grabador = mime
      ? new MediaRecorder(stream, { mimeType: mime })
      : new MediaRecorder(stream);
  } catch (error) {
    stream.getTracks().forEach((pista) => pista.stop());
    console.error('[AMORA] MediaRecorder no disponible:', error);
    mostrarAviso('No se pudo iniciar la grabadora en este navegador.', 'alerta');
    return;
  }

  const grabacion = {
    grabador: grabador,
    stream: stream,
    trozos: [],
    tipo: tipo,
    segundos: 0,
    reloj: null,
    mime: grabador.mimeType || mime
  };
  grabacionActual = grabacion;

  grabador.ondataavailable = (evento) => {
    if (evento.data && evento.data.size > 0) grabacion.trozos.push(evento.data);
  };
  grabador.onerror = (evento) => {
    console.error('[AMORA] Error de grabación:', evento.error || evento);
    mostrarAviso('Ocurrió un error durante la grabación.', 'alerta');
    detenerGrabacion();
  };
  grabador.onstop = () => finalizarGrabacion(grabacion);

  try {
    grabador.start(1000);
  } catch (error) {
    console.error('[AMORA] No se pudo iniciar la grabación:', error);
    grabacionActual = null;
    stream.getTracks().forEach((pista) => pista.stop());
    restaurarBotonesGrabacion();
    mostrarAviso('No se pudo iniciar la grabación.', 'alerta');
    return;
  }

  marcarBotonesGrabando(tipo);
  $('mensajeError').hidden = true;

  const limite = tipo === 'video' ? 30 : 120;
  const estado = $('estadoGrabacion');
  estado.textContent = (tipo === 'video' ? 'Grabando video… ' : 'Grabando audio… ') +
    formatoDuracion(0) + ' · pulsa «Detener».';

  if (tipo === 'video') {
    const video = $('videoPrevia');
    video.srcObject = stream;
    video.hidden = false;
    video.play().catch(() => {});
  }

  grabacion.reloj = setInterval(() => {
    if (grabacionActual !== grabacion) return;
    grabacion.segundos += 1;
    estado.textContent = (tipo === 'video' ? 'Grabando video… ' : 'Grabando audio… ') +
      formatoDuracion(grabacion.segundos) + ' · pulsa «Detener».';

    if (grabacion.segundos >= limite) {
      mostrarAviso(tipo === 'video'
        ? 'Se alcanzó el límite de 30 segundos de video.'
        : 'Se alcanzó el límite de 2 minutos de audio.', 'info');
      detenerGrabacion();
    }
  }, 1000);
}

$('btnGrabarAudio')?.addEventListener('click', () => {
  if (grabacionActual) {
    if (grabacionActual.tipo === 'audio') detenerGrabacion();
    else mostrarAviso('Detén primero la grabación de video.', 'info');
    return;
  }
  iniciarGrabacion('audio');
});

$('btnGrabarVideo')?.addEventListener('click', () => {
  if (grabacionActual) {
    if (grabacionActual.tipo === 'video') detenerGrabacion();
    else mostrarAviso('Detén primero la grabación de audio.', 'info');
    return;
  }
  iniciarGrabacion('video');
});

$('btnDescartarGrabacion')?.addEventListener('click', () => {
  limpiarArchivoMensaje();
  mostrarAviso('Archivo descartado', 'info');
});

$('inputMensajeArchivo')?.addEventListener('change', (evento) => {
  const archivo = evento.target.files && evento.target.files[0];
  evento.target.value = '';
  if (!archivo) return;

  const esAudio = archivo.type.startsWith('audio/');
  const esVideo = archivo.type.startsWith('video/');

  if (!esAudio && !esVideo) {
    mostrarAviso('Elige un archivo de audio o de video.', 'alerta');
    return;
  }
  if (archivo.size > 25 * 1024 * 1024) {
    mostrarAviso('El archivo supera los 25 MB. Elige uno más pequeño.', 'alerta');
    return;
  }
  if (grabacionActual) {
    mostrarAviso('Detén la grabación antes de subir un archivo.', 'info');
    return;
  }
  if (mensajeGrabado) {
    /* Reemplazo directo, sin diálogo del navegador. */
    mostrarAviso(' Se reemplazó el archivo anterior.', 'info');
  }

  limpiarArchivoMensaje();
  mensajeGrabado = {
    blob: archivo,
    tipo: esVideo ? 'video' : 'audio',
    mime: archivo.type,
    duracion: null,
    tamano: archivo.size,
    nombre: archivo.name
  };
  mostrarPreviaMensaje();
});

$('formMensaje')?.addEventListener('reset', () => {
  limpiarArchivoMensaje();
  $('mensajeError').hidden = true;
});

$('formMensaje')?.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const error = $('mensajeError');
  const nombre = $('mensajeNombre').value.trim();
  const relacion = $('mensajeRelacion').value.trim();
  const texto = $('mensajeTexto').value.trim();

  if (!nombre) {
    error.textContent = 'Escribe tu nombre para que los novios sepan quién envía el mensaje.';
    error.hidden = false;
    $('mensajeNombre').focus();
    return;
  }

  if (!mensajeGrabado) {
    error.textContent = 'Graba un audio, graba un video o sube un archivo para acompañar tu mensaje.';
    error.hidden = false;
    $('btnGrabarAudio').focus();
    return;
  }

  error.hidden = true;
  const boton = evento.target.querySelector('button[type=submit]');
  if (boton) boton.disabled = true;

  const mensaje = {
    id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    nombre: nombre,
    relacion: relacion,
    texto: texto,
    tipo: mensajeGrabado.tipo,
    mime: mensajeGrabado.mime,
    duracion: mensajeGrabado.duracion,
    tamano: mensajeGrabado.tamano,
    creada: new Date().toISOString(),
    estado: 'aprobado',
    blob: mensajeGrabado.blob
  };

  try {
    await bdGuardar('mensajes', mensaje);
    evento.target.reset();
    await cargarMensajes();
    mostrarAviso(' ¡Mensaje publicado en el muro del estudio!', 'ok');
  } catch (fatal) {
    console.error('[AMORA] No se pudo guardar el mensaje:', fatal);
    error.textContent = 'No se pudo guardar el mensaje en este dispositivo. Inténtalo de nuevo.';
    error.hidden = false;
  } finally {
    if (boton) boton.disabled = false;
  }
});

/* ========================= CÁPSULA DEL TIEMPO =========================== */

let capsulas = [];
let firmaCapsulas = '';
const urlsCapsulas = [];

function fechaLegibleHora(valor) {
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '';
  try {
    return fecha.toLocaleString('es-MX', {
      day: 'numeric', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  } catch (error) {
    return fecha.toLocaleDateString('es-MX');
  }
}

function textoCuentaCapsula(valor) {
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '';
  const diferencia = fecha.getTime() - Date.now();

  if (diferencia <= 0) return 'Cápsula abierta';

  const dias = Math.floor(diferencia / 86400000);
  const horas = Math.floor((diferencia % 86400000) / 3600000);
  const minutos = Math.max(1, Math.floor((diferencia % 3600000) / 60000));

  if (dias > 0) return 'Se abre en ' + dias + ' d ' + horas + ' h';
  if (horas > 0) return 'Se abre en ' + horas + ' h ' + minutos + ' min';
  return 'Se abre en ' + minutos + ' min';
}

function firmaEstadoCapsulas() {
  return capsulas.map((capsula) => {
    const abierta = new Date(capsula.apertura).getTime() <= Date.now();
    return capsula.id + ':' + (abierta ? '1' : '0');
  }).join('|');
}

function crearCapsula(capsula) {
  const abierta = new Date(capsula.apertura).getTime() <= Date.now();

  const articulo = document.createElement('article');
  articulo.className = 'capsula ' + (abierta ? 'capsula--abierta' : 'capsula--bloqueada');
  articulo.dataset.id = capsula.id;

  const sello = document.createElement('div');
  sello.className = 'capsula__sello';
  sello.setAttribute('aria-hidden', 'true');
  sello.textContent = abierta ? '' : '';

  const titulo = document.createElement('h3');
  titulo.className = 'capsula__titulo';
  titulo.textContent = capsula.titulo;

  const fecha = document.createElement('p');
  fecha.className = 'capsula__fecha';
  fecha.textContent = 'Se abre el ' + fechaLegibleHora(capsula.apertura);

  const cuenta = document.createElement('span');
  cuenta.className = 'capsula__cuenta';
  cuenta.dataset.cuentaCapsula = capsula.apertura;
  cuenta.textContent = textoCuentaCapsula(capsula.apertura);

  articulo.append(sello, titulo, fecha, cuenta);

  if (abierta) {
    if (capsula.mensaje) {
      const mensaje = document.createElement('p');
      mensaje.className = 'capsula__mensaje';
      mensaje.textContent = capsula.mensaje;
      articulo.appendChild(mensaje);
    }

    const fotos = Array.isArray(capsula.fotos) ? capsula.fotos : [];
    if (fotos.length) {
      const galeria = document.createElement('div');
      galeria.className = 'capsula__fotos';

      fotos.forEach((foto) => {
        const url = URL.createObjectURL(foto.blob);
        urlsCapsulas.push(url);

        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'capsula__foto';
        boton.dataset.accion = 'ver';
        boton.dataset.src = url;
        boton.dataset.pie = capsula.titulo;
        boton.dataset.alt = foto.nombre || 'Fotografía de la cápsula';

        const img = document.createElement('img');
        img.src = url;
        img.alt = foto.nombre || 'Fotografía de la cápsula';
        img.loading = 'lazy';

        boton.appendChild(img);
        galeria.appendChild(boton);
      });

      articulo.appendChild(galeria);
    }

    if (!capsula.mensaje && !fotos.length) {
      const vacia = document.createElement('p');
      vacia.className = 'capsula__candado';
      vacia.textContent = 'Esta cápsula se abrió sin contenido guardado.';
      articulo.appendChild(vacia);
    }
  } else {
    const candado = document.createElement('p');
    candado.className = 'capsula__candado';
    candado.textContent = 'Contenido sellado. Podrás abrirlo cuando llegue la fecha.';
    articulo.appendChild(candado);
  }

  const borrar = document.createElement('button');
  borrar.type = 'button';
  borrar.className = 'capsula__borrar';
  borrar.dataset.accion = 'borrar';
  borrar.dataset.id = capsula.id;
  borrar.textContent = '✕ Eliminar';
  articulo.appendChild(borrar);

  return articulo;
}

function pintarCapsulas() {
  urlsCapsulas.forEach((url) => URL.revokeObjectURL(url));
  urlsCapsulas.length = 0;

  const contenedor = $('listaCapsulas');
  if (!contenedor) return;

  const ordenadas = capsulas.slice().sort((a, b) => {
    return new Date(a.apertura) - new Date(b.apertura);
  });

  contenedor.replaceChildren(...ordenadas.map(crearCapsula));

  const vacio = $('capsulasVacio');
  if (vacio) vacio.hidden = capsulas.length > 0;

  const contador = $('contadorCapsulas');
  if (contador) {
    contador.textContent = capsulas.length === 1
      ? '1 cápsula'
      : capsulas.length + ' cápsulas';
  }

  firmaCapsulas = firmaEstadoCapsulas();
}

async function cargarCapsulas() {
  try {
    capsulas = await bdTodo('capsulas');
  } catch (error) {
    console.warn('[AMORA] No se pudieron leer las cápsulas:', error);
    capsulas = [];
  }
  pintarCapsulas();
}

function actualizarRelojCapsulas() {
  if (!capsulas.length) return;

  if (firmaEstadoCapsulas() !== firmaCapsulas) {
    pintarCapsulas();
    return;
  }

  document.querySelectorAll('[data-cuenta-capsula]').forEach((elemento) => {
    elemento.textContent = textoCuentaCapsula(elemento.dataset.cuentaCapsula);
  });
}

async function eliminarCapsula(id) {
  /* Borrado directo: sin diálogo de confirmación del navegador. */
  try {
    await bdBorrar('capsulas', id);
    await cargarCapsulas();
    mostrarAviso('✕ Cápsula eliminada', 'alerta');
  } catch (error) {
    console.error('[AMORA] No se pudo eliminar la cápsula:', error);
    mostrarAviso('No se pudo eliminar la cápsula.', 'alerta');
  }
}

$('listaCapsulas')?.addEventListener('click', (evento) => {
  const ver = evento.target.closest('button[data-accion="ver"]');
  if (ver) {
    abrirVisor(ver.dataset.src, ver.dataset.alt, ver.dataset.pie);
    return;
  }

  const borrar = evento.target.closest('button[data-accion="borrar"]');
  if (borrar) eliminarCapsula(borrar.dataset.id);
});

$('formCapsula')?.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const error = $('capsulaError');
  const titulo = $('capsulaTitulo').value.trim();
  const aperturaValor = $('capsulaApertura').value;
  const mensaje = $('capsulaMensaje').value.trim();
  const archivos = Array.from($('capsulaFotos').files || []);
  const apertura = new Date(aperturaValor);

  if (!titulo) {
    error.textContent = 'Escribe un título para la cápsula.';
    error.hidden = false;
    $('capsulaTitulo').focus();
    return;
  }

  if (!aperturaValor || Number.isNaN(apertura.getTime()) || apertura.getTime() <= Date.now()) {
    error.textContent = 'Elige una fecha y hora futura para abrir la cápsula.';
    error.hidden = false;
    $('capsulaApertura').focus();
    return;
  }

  if (!mensaje && !archivos.length) {
    error.textContent = 'Escribe un mensaje o adjunta al menos una fotografía.';
    error.hidden = false;
    $('capsulaMensaje').focus();
    return;
  }

  if (archivos.length > 12) {
    error.textContent = 'Puedes guardar como máximo 12 fotografías por cápsula.';
    error.hidden = false;
    return;
  }

  for (const archivo of archivos) {
    if (!archivo.type.startsWith('image/')) {
      error.textContent = 'Solo se pueden guardar imágenes en la cápsula.';
      error.hidden = false;
      return;
    }
    if (archivo.size > 10 * 1024 * 1024) {
      error.textContent = 'La imagen "' + archivo.name + '" supera los 10 MB.';
      error.hidden = false;
      return;
    }
  }

  error.hidden = true;
  const boton = evento.target.querySelector('button[type=submit]');
  if (boton) boton.disabled = true;

  const fotos = archivos.map((archivo) => ({
    nombre: archivo.name,
    tipo: archivo.type,
    blob: archivo
  }));

  const capsula = {
    id: 'cap' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    titulo: titulo,
    mensaje: mensaje,
    apertura: apertura.toISOString(),
    creada: new Date().toISOString(),
    fotos: fotos
  };

  try {
    await bdGuardar('capsulas', capsula);
    evento.target.reset();
    await cargarCapsulas();
    mostrarAviso(' Cápsula sellada hasta el ' + fechaLegibleHora(capsula.apertura), 'ok');
  } catch (fatal) {
    console.error('[AMORA] No se pudo guardar la cápsula:', fatal);
    error.textContent = 'No se pudo guardar la cápsula en este dispositivo. Inténtalo de nuevo.';
    error.hidden = false;
  } finally {
    if (boton) boton.disabled = false;
  }
});

function configurarMinCapsula() {
  const entrada = $('capsulaApertura');
  if (!entrada) return;
  const ahora = new Date();
  ahora.setMinutes(ahora.getMinutes() - ahora.getTimezoneOffset());
  entrada.min = ahora.toISOString().slice(0, 16);
}

/* ========================= INSTALAR APP (PWA) =========================== */

let eventoInstalacion = null;

const botonInstalar = $('btnInstalar');
const avisoInstalar = $('avisoInstalar');

/* El navegador lanza 'beforeinstallprompt' cuando la PWA ya es instalable.
   Se guarda el evento y se muestra el botón para lanzarlo cuando el usuario quiera. */
window.addEventListener('beforeinstallprompt', (evento) => {
  evento.preventDefault();        // evita el cuadro automático del navegador
  eventoInstalacion = evento;     // se guarda para usarlo después
  if (botonInstalar) botonInstalar.hidden = false;
  console.log('[AMORA] PWA instalable: botón "Instalar app" listo');
});

botonInstalar?.addEventListener('click', async () => {
  if (!eventoInstalacion) return;
  eventoInstalacion.prompt();                      // muestra el diálogo de instalación
  const { outcome } = await eventoInstalacion.userChoice;
  console.log('[AMORA] Instalación:', outcome);
  eventoInstalacion = null;
  botonInstalar.hidden = true;
});

/* Una vez instalada, se oculta el botón y se agradece */
window.addEventListener('appinstalled', () => {
  eventoInstalacion = null;
  if (botonInstalar) botonInstalar.hidden = true;
  if (avisoInstalar) avisoInstalar.hidden = false;
  console.log('[AMORA] App instalada correctamente');
});

/* ======================= SERVICE WORKER (fondo) ========================= */

if ('serviceWorker' in navigator) {
  /* ¿La página ya estaba controlada por un SW? Sirve para no mostrar el
     aviso la primera vez que se instala (solo cuando llega un CAMBIO). */
  let controlPrevio = !!navigator.serviceWorker.controller;
  let avisoVersionMostrado = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    const yaControlada = controlPrevio;
    controlPrevio = true;
    if (!yaControlada || avisoVersionMostrado) return;   /* primera instalación */

    avisoVersionMostrado = true;
    if (document.getElementById('versionAviso')) return;

    const banda = document.createElement('div');
    banda.className = 'version-aviso';
    banda.id = 'versionAviso';
    banda.setAttribute('role', 'status');

    const texto = document.createElement('span');
    texto.textContent = ' Hay una versión nueva de AMORA STUDIO.';

    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'version-aviso__boton';
    boton.textContent = 'Recargar';
    boton.addEventListener('click', () => {
      boton.textContent = 'Recargando…';
      boton.disabled = true;
      window.location.reload();
    });

    const cerrar = document.createElement('button');
    cerrar.type = 'button';
    cerrar.className = 'version-aviso__cerrar';
    cerrar.textContent = 'Ahora no';
    cerrar.setAttribute('aria-label', 'Cerrar aviso de versión nueva');
    cerrar.addEventListener('click', () => banda.remove());

    banda.append(texto, boton, cerrar);
    document.body.appendChild(banda);
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .then(() => {
        console.log('[AMORA] Service Worker listo (la página queda en caché)');
        navigator.serviceWorker.getRegistration()
          .then((registro) => registro && registro.update())
          .catch(() => {});
      })
      .catch((error) => console.warn('[AMORA] Service Worker no disponible:', error));
  });
}

/* ================================ INICIO ================================= */

async function iniciarAplicacion() {
  sumarVisita();
  pintarRecuerdos();

  actualizarSelectPresentacion();

  await cargarFotosUsuario();
  pintarAlbumes();
  pintarMosaico();

  await cargarMensajes();
  iniciarAcceso();

  await cargarCapsulas();

  configurarAvisos();
  limpiarEventosPruebaAviso();
  pintarProximas();
  configurarMinCapsula();
  actualizarNavegacion();

  pintarCatalogo();
  inicializarBuscadorTienda();
  pintarCarrito();
  precargarCarta();

  /* Personalización del dueño (panel  se aplica al arrancar y se
     construye el panel con los valores que quedaron guardados. */
  aplicarPersonalizacion();
  inicializarEditor();

  /* ¿La invitación pública responde? Si no, el QR usa el texto de respaldo
     en lugar de apuntar a una página que no se abriría. */
  await cargarUrlPublica();
  comprobarPublicacion();

  /* Transiciones: las secciones se revelan al hacer scroll. */
  activarRevelaciones();

  /* Revisión de notificaciones: al abrir y después en ciclo ADAPTATIVO.
     Cada 60 s en calma; cada 5 s cuando algún evento está por llegar,
     para no perder las etapas «falta 1 minuto» y «¡ES AHORA!».
     No es un servicio push: si se cierra la app, no hay revisión. */
  if (leerConfigAvisos().activado) {
    setTimeout(() => revisarAvisos(false), 1500);
  }

  function programarRevisionAvisos() {
    const hayCercano = leerRecuerdos().some((recuerdo) => {
      const fecha = proximaOcurrencia(recuerdo);
      return fecha && fecha.getTime() - Date.now() <= 95000;
    });
    setTimeout(async () => {
      if (!document.hidden) {
        try {
          await revisarAvisos(false);
        } catch (error) {
          console.warn('[AMORA] Revisión de avisos fallida:', error);
        }
      }
      programarRevisionAvisos();
    }, hayCercano ? 5000 : 60000);
  }
  programarRevisionAvisos();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      actualizarRelojProximas();
      revisarAvisos(false);
    }
  });

  /* Relojes visuales: cápsulas, próximas fechas y recuerdos. */
  setInterval(actualizarRelojCapsulas, 30000);
  setInterval(actualizarRelojProximas, 20000);
}

/* ==========================================================================
   PANEL DE EDICIÓN (CMS)
   Permite cambiar textos, imágenes y productos de toda la página.
   Todo se guarda en el navegador del usuario (localStorage) y se aplica
   en vivo mientras escribe. No se envía nada a ningún servidor.
   ========================================================================== */

const CLAVE_EDITOR_TEXTOS = 'amora_editor_textos';
const CLAVE_EDITOR_IMAGENES = 'amora_editor_imagenes';
const CLAVE_EDITOR_PRODUCTOS = 'amora_editor_productos';

/* ---------- Mapa de textos: clave → dónde vive cada dato en la página ---- */
const CAMPOS_EDITOR = [
  /* Portada */
  { grupo: 'Portada', clave: 'banda', etiqueta: 'Banda superior (marquesina)', sel: '#editaBanda' },
  { grupo: 'Portada', clave: 'sobre', etiqueta: 'Línea de especialidad', sel: '#editaSobre' },
  { grupo: 'Portada', clave: 'kicker', etiqueta: 'Kicker en inglés', sel: '#editaKicker' },
  { grupo: 'Portada', clave: 'titulo1', etiqueta: 'Título · primera línea', sel: '#editaTitulo1' },
  { grupo: 'Portada', clave: 'titulo2', etiqueta: 'Título · segunda línea (cursiva)', sel: '#editaTitulo2' },
  { grupo: 'Portada', clave: 'copla', etiqueta: 'Descripción de la portada', sel: '#editaCopla', tipo: 'area' },
  { grupo: 'Portada', clave: 'notaHero', etiqueta: 'Nota bajo el buscador', sel: '#editaNotaHero' },

  /* Accesos rápidos */
  { grupo: 'Accesos rápidos', clave: 'tile1t', etiqueta: 'Acceso 1 · título', sel: '.accesos-rapidos article:nth-of-type(1) h3' },
  { grupo: 'Accesos rápidos', clave: 'tile1d', etiqueta: 'Acceso 1 · descripción', sel: '.accesos-rapidos article:nth-of-type(1) p', tipo: 'area' },
  { grupo: 'Accesos rápidos', clave: 'tile2t', etiqueta: 'Acceso 2 · título', sel: '.accesos-rapidos article:nth-of-type(2) h3' },
  { grupo: 'Accesos rápidos', clave: 'tile2d', etiqueta: 'Acceso 2 · descripción', sel: '.accesos-rapidos article:nth-of-type(2) p', tipo: 'area' },
  { grupo: 'Accesos rápidos', clave: 'tile3t', etiqueta: 'Acceso 3 · título', sel: '.accesos-rapidos article:nth-of-type(3) h3' },
  { grupo: 'Accesos rápidos', clave: 'tile3d', etiqueta: 'Acceso 3 · descripción', sel: '.accesos-rapidos article:nth-of-type(3) p', tipo: 'area' },

  /* Servicios del estudio */
  { grupo: 'Servicios del estudio', clave: 'serv1t', etiqueta: 'Servicio 1 · título', sel: '.servicios .servicio:nth-of-type(1) h3' },
  { grupo: 'Servicios del estudio', clave: 'serv1d', etiqueta: 'Servicio 1 · descripción', sel: '.servicios .servicio:nth-of-type(1) p', tipo: 'area' },
  { grupo: 'Servicios del estudio', clave: 'serv2t', etiqueta: 'Servicio 2 · título', sel: '.servicios .servicio:nth-of-type(2) h3' },
  { grupo: 'Servicios del estudio', clave: 'serv2d', etiqueta: 'Servicio 2 · descripción', sel: '.servicios .servicio:nth-of-type(2) p', tipo: 'area' },
  { grupo: 'Servicios del estudio', clave: 'serv3t', etiqueta: 'Servicio 3 · título', sel: '.servicios .servicio:nth-of-type(3) h3' },
  { grupo: 'Servicios del estudio', clave: 'serv3d', etiqueta: 'Servicio 3 · descripción', sel: '.servicios .servicio:nth-of-type(3) p', tipo: 'area' },
  { grupo: 'Servicios del estudio', clave: 'serv4t', etiqueta: 'Servicio 4 · título', sel: '.servicios .servicio:nth-of-type(4) h3' },
  { grupo: 'Servicios del estudio', clave: 'serv4d', etiqueta: 'Servicio 4 · descripción', sel: '.servicios .servicio:nth-of-type(4) p', tipo: 'area' },

  /* Paquetes */
  { grupo: 'Paquetes', clave: 'paq1nombre', etiqueta: 'Paquete 1 · nombre', sel: '.paquetes .premio:nth-of-type(1) .premio__nombre' },
  { grupo: 'Paquetes', clave: 'paq1precio', etiqueta: 'Paquete 1 · precio en pesos', sel: '.paquetes .premio:nth-of-type(1) .premio__desde strong' },
  { grupo: 'Paquetes', clave: 'paq1voto', etiqueta: 'Paquete 1 · etiqueta (1ª línea en negrita)', sel: '.paquetes .premio:nth-of-type(1) .premio__voto', tipo: 'fuerte' },
  { grupo: 'Paquetes', clave: 'paq1lista', etiqueta: 'Paquete 1 · incluye (una línea por punto)', sel: '.paquetes .premio:nth-of-type(1) ul', tipo: 'lista' },
  { grupo: 'Paquetes', clave: 'paq2nombre', etiqueta: 'Paquete 2 · nombre', sel: '.paquetes .premio:nth-of-type(2) .premio__nombre' },
  { grupo: 'Paquetes', clave: 'paq2precio', etiqueta: 'Paquete 2 · precio en pesos', sel: '.paquetes .premio:nth-of-type(2) .premio__desde strong' },
  { grupo: 'Paquetes', clave: 'paq2voto', etiqueta: 'Paquete 2 · etiqueta (1ª línea en negrita)', sel: '.paquetes .premio:nth-of-type(2) .premio__voto', tipo: 'fuerte' },
  { grupo: 'Paquetes', clave: 'paq2lista', etiqueta: 'Paquete 2 · incluye (una línea por punto)', sel: '.paquetes .premio:nth-of-type(2) ul', tipo: 'lista' },
  { grupo: 'Paquetes', clave: 'paq3nombre', etiqueta: 'Paquete 3 · nombre', sel: '.paquetes .premio:nth-of-type(3) .premio__nombre' },
  { grupo: 'Paquetes', clave: 'paq3precio', etiqueta: 'Paquete 3 · precio en pesos', sel: '.paquetes .premio:nth-of-type(3) .premio__desde strong' },
  { grupo: 'Paquetes', clave: 'paq3voto', etiqueta: 'Paquete 3 · etiqueta (1ª línea en negrita)', sel: '.paquetes .premio:nth-of-type(3) .premio__voto', tipo: 'fuerte' },
  { grupo: 'Paquetes', clave: 'paq3lista', etiqueta: 'Paquete 3 · incluye (una línea por punto)', sel: '.paquetes .premio:nth-of-type(3) ul', tipo: 'lista' },

  /* Títulos de cada sección */
  { grupo: 'Títulos de sección', clave: 'secEstudio', etiqueta: 'Servicios y paquetes', sel: '#estudio .titulo-seccion h2' },
  { grupo: 'Títulos de sección', clave: 'secTienda', etiqueta: 'Tienda de adornos', sel: '#tienda .titulo-seccion h2' },
  { grupo: 'Títulos de sección', clave: 'secCollage', etiqueta: 'Álbum AMORA', sel: '#collage .titulo-seccion h2' },
  { grupo: 'Títulos de sección', clave: 'secAlbumes', etiqueta: 'Álbumes por momentos', sel: '#albumes .titulo-seccion h2' },
  { grupo: 'Títulos de sección', clave: 'secPresentacion', etiqueta: 'Modo presentación', sel: '#presentacion .titulo-seccion h2' },
  { grupo: 'Títulos de sección', clave: 'secRecuerdos', etiqueta: 'Libro de recuerdos', sel: '#recuerdos .titulo-seccion h2' },
  { grupo: 'Títulos de sección', clave: 'secAvisos', etiqueta: 'Avisos por minutos', sel: '#avisos .titulo-seccion h2' },
  { grupo: 'Títulos de sección', clave: 'secMensajes', etiqueta: 'Mensajes de invitados', sel: '#mensajes .titulo-seccion h2' },
  { grupo: 'Títulos de sección', clave: 'secCarta', etiqueta: 'Experiencia digital (carta)', sel: '#carta .titulo-seccion h2' },
  { grupo: 'Títulos de sección', clave: 'secCapsula', etiqueta: 'Cápsula del tiempo', sel: '#capsula .titulo-seccion h2' },

  /* Recordatorios */
  { grupo: 'Recordatorios', clave: 'avisoAvisos', etiqueta: 'Texto explicativo de la sección', sel: '#avisos .aviso', tipo: 'area' },

  /* Carta de invitación (textos fijos de la tarjeta) */
  { grupo: 'Carta de invitación', clave: 'cartaConvite', etiqueta: 'Carta · convite superior', sel: '#cartaTarjeta .carta__convite' },
  { grupo: 'Carta de invitación', clave: 'cartaLinea', etiqueta: 'Carta · línea de bendición', sel: '#cartaTarjeta .carta__linea' },
  { grupo: 'Carta de invitación', clave: 'cartaEstudio', etiqueta: 'Carta · firma del estudio', sel: '#cartaTarjeta .carta__estudio' },

  /* Pie de página */
  { grupo: 'Pie de página', clave: 'pieTagline', etiqueta: 'Línea de marca', sel: '.pie__marca span' },
  { grupo: 'Pie de página', clave: 'pieOficio', etiqueta: 'Descripción del estudio', sel: '.pie__oficio', tipo: 'area' },
  { grupo: 'Pie de página', clave: 'pieDireccion', etiqueta: 'Dirección', sel: '#editaPieDireccion' },
  { grupo: 'Pie de página', clave: 'pieCiudad', etiqueta: 'Ciudad', sel: '#editaPieCiudad' },
  { grupo: 'Pie de página', clave: 'pieTelefono', etiqueta: 'Teléfono', sel: '#editaPieTelefono', tipo: 'telefono' },
  { grupo: 'Pie de página', clave: 'pieHorario', etiqueta: 'Horario', sel: '#editaPieHorario' },
  { grupo: 'Pie de página', clave: 'pieCitas', etiqueta: 'Citas a nombre de', sel: '#editaPieCitas' }
];

/* Cada producto de la tienda se puede renombrar, reprecificar y redescribir. */
const CAMPOS_PRODUCTOS = CATALOGO.flatMap((producto) => [
  { grupo: 'Productos de la tienda', clave: producto.id + '|nombre', etiqueta: producto.nombre + ' · nombre', pid: producto.id, tipo: 'texto' },
  { grupo: 'Productos de la tienda', clave: producto.id + '|precio', etiqueta: producto.nombre + ' · precio en pesos', pid: producto.id, tipo: 'numero' },
  { grupo: 'Productos de la tienda', clave: producto.id + '|descripcion', etiqueta: producto.nombre + ' · descripción', pid: producto.id, tipo: 'area' }
]);

/* Imágenes editables de la página (fondo de portada, fotos y catálogo). */
function listadoImagenesEditor() {
  const fijas = [
    { grupo: 'Portada', clave: 'fondoPortada', etiqueta: 'Fondo de la portada', sel: '.invitacion', tipo: 'fondo' },
    { grupo: 'Portada', clave: 'tile1', etiqueta: 'Acceso rápido 1', sel: '.accesos-rapidos article:nth-of-type(1) img' },
    { grupo: 'Portada', clave: 'tile2', etiqueta: 'Acceso rápido 2', sel: '.accesos-rapidos article:nth-of-type(2) img' },
    { grupo: 'Portada', clave: 'tile3', etiqueta: 'Acceso rápido 3', sel: '.accesos-rapidos article:nth-of-type(3) img' },
    { grupo: 'Servicios del estudio', clave: 'serv1', etiqueta: 'Servicio 1', sel: '.servicios .servicio:nth-of-type(1) img' },
    { grupo: 'Servicios del estudio', clave: 'serv2', etiqueta: 'Servicio 2', sel: '.servicios .servicio:nth-of-type(2) img' },
    { grupo: 'Servicios del estudio', clave: 'serv3', etiqueta: 'Servicio 3', sel: '.servicios .servicio:nth-of-type(3) img' },
    { grupo: 'Servicios del estudio', clave: 'serv4', etiqueta: 'Servicio 4', sel: '.servicios .servicio:nth-of-type(4) img' },
    { grupo: 'Paquetes', clave: 'paq1', etiqueta: 'Foto del paquete 1', sel: '.paquetes .premio:nth-of-type(1) img' },
    { grupo: 'Paquetes', clave: 'paq2', etiqueta: 'Foto del paquete 2', sel: '.paquetes .premio:nth-of-type(2) img' },
    { grupo: 'Paquetes', clave: 'paq3', etiqueta: 'Foto del paquete 3', sel: '.paquetes .premio:nth-of-type(3) img' },
    { grupo: 'Álbum AMORA', clave: 'collage', etiqueta: 'Álbum (imagen grande)', sel: '#collage figure.marco img' },
    { grupo: 'Tienda · cómo comprar', clave: 'paso1', etiqueta: 'Paso 1', sel: '.compra-paso:nth-of-type(1) img' },
    { grupo: 'Tienda · cómo comprar', clave: 'paso2', etiqueta: 'Paso 2', sel: '.compra-paso:nth-of-type(2) img' },
    { grupo: 'Tienda · cómo comprar', clave: 'paso3', etiqueta: 'Paso 3', sel: '.compra-paso:nth-of-type(3) img' }
  ];
  const productos = CATALOGO.map((producto) => ({
    grupo: 'Tienda · productos',
    clave: 'producto-' + producto.id,
    etiqueta: producto.nombre,
    sel: '#catalogoTienda .producto[data-id="' + producto.id + '"] img'
  }));
  return fijas.concat(productos);
}

/* ---------- Guardado en el navegador ------------------------------------ */
function leerObjetoEditor(clave) {
  try {
    const crudo = JSON.parse(localStorage.getItem(clave) || '{}');
    return crudo && typeof crudo === 'object' && !Array.isArray(crudo) ? crudo : {};
  } catch (error) {
    console.warn('[AMORA] Personalización ilegible:', error);
    return {};
  }
}

function guardarObjetoEditor(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
    return true;
  } catch (error) {
    console.warn('[AMORA] No se pudo guardar la personalización:', error);
    mostrarAviso('No se pudo guardar: el navegador se quedó sin espacio. Usa imágenes más ligeras.', 'alerta');
    return false;
  }
}

/* ---------- Textos: captura del original y aplicación en vivo ------------ */
const originalesTexto = new Map();   /* selector → contenido original */
const originalesHref = new Map();    /* selector → enlace tel: original */

function originalDeCampo(campo) {
  if (originalesTexto.has(campo.sel)) return originalesTexto.get(campo.sel);
  const alvo = document.querySelector(campo.sel);
  if (!alvo) return null;
  const original = campo.tipo === 'lista'
    ? Array.from(alvo.children).map((hijo) => hijo.textContent)
    : alvo.innerHTML;
  originalesTexto.set(campo.sel, original);
  if (campo.tipo === 'telefono') originalesHref.set(campo.sel, alvo.getAttribute('href') || '');
  return original;
}

function aplicarCampoTexto(campo, valor) {
  const alvo = document.querySelector(campo.sel);
  if (!alvo) return;
  const original = originalDeCampo(campo);
  if (original === null || original === undefined) return;

  const vacio = valor === null || valor === undefined || String(valor).trim() === '';

  /* Vacío → se devuelve el contenido original de la página. */
  if (vacio) {
    if (campo.tipo === 'lista') {
      alvo.replaceChildren(...original.map((texto) => {
        const li = document.createElement('li');
        li.textContent = texto;
        return li;
      }));
    } else {
      alvo.innerHTML = original;
    }
    if (campo.tipo === 'telefono') alvo.setAttribute('href', originalesHref.get(campo.sel) || '');
    return;
  }

  const texto = String(valor);

  if (campo.tipo === 'lista') {
    const lineas = texto.split('\n').map((linea) => linea.trim()).filter(Boolean);
    alvo.replaceChildren(...lineas.map((linea) => {
      const li = document.createElement('li');
      li.textContent = linea;
      return li;
    }));
  } else if (campo.tipo === 'fuerte') {
    const partes = texto.split('\n');
    const fuerte = document.createElement('strong');
    fuerte.textContent = partes[0].trim();
    const resto = partes.slice(1).join(' ').replace(/\s+/g, ' ').trim();
    alvo.replaceChildren(fuerte);
    if (resto) alvo.append(document.createTextNode(' ' + resto));
  } else if (campo.tipo === 'telefono') {
    const limpio = texto.replace(/\s+/g, ' ').trim();
    alvo.textContent = limpio;
    const digitos = texto.replace(/\D/g, '');
    if (digitos) alvo.setAttribute('href', 'tel:' + digitos);
  } else if (campo.tipo === 'area') {
    alvo.textContent = texto;
  } else {
    alvo.textContent = texto.replace(/\s+/g, ' ').trim();
  }
}

function aplicarTextosEditor() {
  const guardados = leerObjetoEditor(CLAVE_EDITOR_TEXTOS);
  CAMPOS_EDITOR.forEach((campo) => {
    const valor = Object.prototype.hasOwnProperty.call(guardados, campo.clave)
      ? guardados[campo.clave] : '';
    aplicarCampoTexto(campo, valor);
  });
}

/* ---------- Imágenes: captura del original y aplicación ----------------- */
const originalesImagen = new Map();  /* selector → src original */
const originalesFondo = new Map();   /* selector → estilo de fondo original */

function aplicarCampoImagen(campo, valor) {
  const alvo = document.querySelector(campo.sel);
  if (!alvo) return;

  if (campo.tipo === 'fondo') {
    if (!originalesFondo.has(campo.sel)) originalesFondo.set(campo.sel, alvo.style.backgroundImage || '');
    alvo.style.backgroundImage = valor ? 'url("' + valor + '")' : originalesFondo.get(campo.sel);
    return;
  }

  if (!originalesImagen.has(campo.sel)) originalesImagen.set(campo.sel, alvo.getAttribute('src') || '');
  const original = originalesImagen.get(campo.sel);
  alvo.setAttribute('src', valor && typeof valor === 'string' ? valor : original);
}

function aplicarImagenesEditor() {
  const guardados = leerObjetoEditor(CLAVE_EDITOR_IMAGENES);
  listadoImagenesEditor().forEach((campo) => aplicarCampoImagen(campo, guardados[campo.clave]));
}

function aplicarPersonalizacion() {
  aplicarTextosEditor();
  aplicarImagenesEditor();
  aplicarEstiloCarta();
}

/* ---------- Lectura del valor que está en la página ---------------------- */
function valorEnPagina(campo) {
  const alvo = document.querySelector(campo.sel);
  if (!alvo) return '';
  if (campo.tipo === 'lista') {
    return Array.from(alvo.children).map((hijo) => hijo.textContent.trim()).join('\n');
  }
  if (campo.tipo === 'fuerte') {
    const fuerte = alvo.querySelector('strong');
    if (!fuerte) return alvo.textContent.replace(/\s+/g, ' ').trim();
    const resto = alvo.textContent.replace(fuerte.textContent, '').replace(/\s+/g, ' ').trim();
    return fuerte.textContent.trim() + (resto ? '\n' + resto : '');
  }
  return alvo.textContent.replace(/\s+/g, ' ').trim();
}

function valorCampo(campo) {
  if (campo.pid) {
    const guardados = leerObjetoEditor(CLAVE_EDITOR_PRODUCTOS);
    const valor = guardados[campo.clave];
    if (valor !== undefined && valor !== null && String(valor).trim() !== '') return String(valor);
    const producto = CATALOGO.find((item) => item.id === campo.pid);
    if (!producto) return '';
    if (campo.tipo === 'numero') return String(producto.precio);
    return campo.tipo === 'area' ? producto.descripcion : producto.nombre;
  }
  return valorEnPagina(campo);
}

/* ---------- Construcción del panel -------------------------------------- */
function agruparParaEditor(campos) {
  const grupos = [];
  campos.forEach((campo) => {
    let grupo = grupos.find((item) => item.nombre === campo.grupo);
    if (!grupo) {
      grupo = { nombre: campo.grupo, campos: [] };
      grupos.push(grupo);
    }
    grupo.campos.push(campo);
  });
  return grupos;
}

function crearGrupoEditor(nombre, campos, creador) {
  const detalle = document.createElement('details');
  detalle.className = 'editor-grupo';
  detalle.open = true;
  const resumen = document.createElement('summary');
  resumen.textContent = nombre;
  const cuerpo = document.createElement('div');
  cuerpo.className = 'editor-grupo__cuerpo';
  campos.forEach((campo) => cuerpo.appendChild(creador(campo)));
  detalle.append(resumen, cuerpo);
  return detalle;
}

function guardarCampoEditor(campo, valor) {
  if (campo.pid) {
    const guardados = leerObjetoEditor(CLAVE_EDITOR_PRODUCTOS);
    if (String(valor).trim() === '') delete guardados[campo.clave];
    else guardados[campo.clave] = valor;
    guardarObjetoEditor(CLAVE_EDITOR_PRODUCTOS, guardados);
    const filtro = $('buscadorTienda') ? $('buscadorTienda').value.trim() : '';
    pintarCatalogo(filtro);
    return;
  }
  const guardados = leerObjetoEditor(CLAVE_EDITOR_TEXTOS);
  if (String(valor).trim() === '') delete guardados[campo.clave];
  else guardados[campo.clave] = valor;
  guardarObjetoEditor(CLAVE_EDITOR_TEXTOS, guardados);
  aplicarCampoTexto(campo, valor);
}

function crearCampoTexto(campo) {
  const etiqueta = document.createElement('label');
  etiqueta.className = 'editor-campo';

  const titulo = document.createElement('span');
  titulo.className = 'editor-campo__titulo';
  titulo.textContent = campo.etiqueta;

  const esLargo = campo.tipo === 'area' || campo.tipo === 'lista' || campo.tipo === 'fuerte';
  const control = document.createElement(esLargo ? 'textarea' : 'input');
  control.className = 'editor-campo__control';
  if (esLargo) control.rows = campo.tipo === 'lista' ? 4 : 3;
  else control.type = 'text';
  control.value = valorCampo(campo);
  control.setAttribute('autocomplete', 'off');
  control.addEventListener('input', () => guardarCampoEditor(campo, control.value));

  etiqueta.append(titulo, control);
  return etiqueta;
}

function construirPestanaTextos() {
  const contenedor = $('editorTextos');
  if (!contenedor) return;
  contenedor.replaceChildren();
  agruparParaEditor(CAMPOS_EDITOR.concat(CAMPOS_PRODUCTOS)).forEach((grupo) => {
    contenedor.appendChild(crearGrupoEditor(grupo.nombre, grupo.campos, crearCampoTexto));
  });
}

function fuenteMiniatura(campo) {
  const alvo = document.querySelector(campo.sel);
  if (!alvo) return '';
  if (campo.tipo === 'fondo') {
    const estilo = getComputedStyle(alvo).backgroundImage || '';
    const coincide = estilo.match(/url\(["']?(.*?)["']?\)/);
    return coincide ? coincide[1] : '';
  }
  return alvo.currentSrc || alvo.getAttribute('src') || '';
}

function crearCampoImagen(campo) {
  const caja = document.createElement('div');
  caja.className = 'editor-imagen';

  const marco = document.createElement('div');
  marco.className = 'editor-imagen__marco';
  const foto = document.createElement('img');
  foto.className = 'editor-imagen__foto';
  foto.alt = '';
  foto.src = fuenteMiniatura(campo);
  marco.appendChild(foto);

  const info = document.createElement('div');
  info.className = 'editor-imagen__info';
  const nombre = document.createElement('p');
  nombre.className = 'editor-imagen__nombre';
  nombre.textContent = campo.etiqueta;
  const estado = document.createElement('p');
  estado.className = 'editor-imagen__estado';
  info.append(nombre, estado);

  const acciones = document.createElement('div');
  acciones.className = 'editor-imagen__acciones';

  const etiqueta = document.createElement('label');
  etiqueta.className = 'editor-boton editor-boton--subir';
  etiqueta.textContent = ' Subir foto ';
  const entrada = document.createElement('input');
  entrada.type = 'file';
  entrada.accept = 'image/*';
  entrada.hidden = true;
  etiqueta.appendChild(entrada);

  const quitar = document.createElement('button');
  quitar.type = 'button';
  quitar.className = 'editor-boton';
  quitar.textContent = '↩ Quitar';

  acciones.append(etiqueta, quitar);
  caja.append(marco, info, acciones);

  const pintarEstado = () => {
    const guardado = leerObjetoEditor(CLAVE_EDITOR_IMAGENES)[campo.clave];
    estado.textContent = guardado ? ' Con foto personalizada' : 'Foto original del sitio';
    estado.classList.toggle('editor-imagen__estado--cambiada', !!guardado);
    quitar.disabled = !guardado;
    foto.src = fuenteMiniatura(campo);
  };
  pintarEstado();

  entrada.addEventListener('change', async () => {
    const archivo = entrada.files && entrada.files[0];
    if (!archivo) return;
    try {
      const dataURL = await redimensionarImagen(archivo);
      const guardados = leerObjetoEditor(CLAVE_EDITOR_IMAGENES);
      guardados[campo.clave] = dataURL;
      if (guardarObjetoEditor(CLAVE_EDITOR_IMAGENES, guardados)) {
        aplicarCampoImagen(campo, dataURL);
        pintarEstado();
        mostrarAviso(' Imagen actualizada: ' + campo.etiqueta, 'info');
      }
    } catch (error) {
      /* Respaldo: si el recorte por canvas no está disponible, se guarda
         el archivo tal cual (ocupa más, pero la foto sí se aplica). */
      try {
        const crudo = await leerArchivoCrudo(archivo);
        const respaldo = leerObjetoEditor(CLAVE_EDITOR_IMAGENES);
        respaldo[campo.clave] = crudo;
        if (guardarObjetoEditor(CLAVE_EDITOR_IMAGENES, respaldo)) {
          aplicarCampoImagen(campo, crudo);
          pintarEstado();
          mostrarAviso(' Imagen guardada: ' + campo.etiqueta, 'info');
        }
      } catch (segundoError) {
        console.warn('[AMORA] No se pudo cargar la imagen:', segundoError);
        mostrarAviso('No se pudo leer esa imagen. Usa JPG o PNG.', 'alerta');
      }
    }
    entrada.value = '';
  });

  quitar.addEventListener('click', () => {
    const guardados = leerObjetoEditor(CLAVE_EDITOR_IMAGENES);
    delete guardados[campo.clave];
    guardarObjetoEditor(CLAVE_EDITOR_IMAGENES, guardados);
    aplicarCampoImagen(campo, null);
    pintarEstado();
    mostrarAviso('↩ Imagen original restaurada: ' + campo.etiqueta, 'info');
  });

  return caja;
}

function construirPestanaImagenes() {
  const contenedor = $('editorImagenes');
  if (!contenedor) return;
  contenedor.replaceChildren();
  agruparParaEditor(listadoImagenesEditor()).forEach((grupo) => {
    contenedor.appendChild(crearGrupoEditor(grupo.nombre, grupo.campos, crearCampoImagen));
  });
}

function actualizarResumenEditor() {
  const resumen = $('editorResumen');
  if (!resumen) return;
  const textos = Object.keys(leerObjetoEditor(CLAVE_EDITOR_TEXTOS)).length;
  const imagenes = Object.keys(leerObjetoEditor(CLAVE_EDITOR_IMAGENES)).length;
  const productos = Object.keys(leerObjetoEditor(CLAVE_EDITOR_PRODUCTOS)).length;
  resumen.textContent = 'Cambios guardados en este navegador: ' + textos +
    ' textos, ' + imagenes + ' imágenes y ' + productos + ' datos de productos.';
}

function construirPanelEditor() {
  construirPestanaTextos();
  construirPestanaImagenes();
  construirPestanaCarta();
  actualizarResumenEditor();
}

/* ---------- Redimensionado de fotos subidas (canvas) -------------------- */
function leerArchivoCrudo(archivo) {
  return new Promise((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onerror = () => rechazar(new Error('No se pudo leer el archivo'));
    lector.onload = () => resolver(lector.result);
    lector.readAsDataURL(archivo);
  });
}

function redimensionarImagen(archivo, maxLado = 1400) {
  return new Promise((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onerror = () => rechazar(new Error('No se pudo leer el archivo'));
    lector.onload = () => {
      const imagen = new Image();
      imagen.onerror = () => rechazar(new Error('El archivo no es una imagen válida'));
      imagen.onload = () => {
        try {
          const escala = Math.min(1, maxLado / Math.max(imagen.width, imagen.height));
          const lienzo = document.createElement('canvas');
          lienzo.width = Math.max(1, Math.round(imagen.width * escala));
          lienzo.height = Math.max(1, Math.round(imagen.height * escala));
          const contexto = lienzo.getContext && lienzo.getContext('2d');
          if (!contexto) { rechazar(new Error('Sin canvas disponible')); return; }
          contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
          resolver(lienzo.toDataURL('image/jpeg', 0.82));
        } catch (error) {
          rechazar(error);
        }
      };
      imagen.src = lector.result;
    };
    lector.readAsDataURL(archivo);
  });
}

/* ---------- Abrir / cerrar / pestañas ----------------------------------- */
function abrirPanelEditor() {
  const panel = $('panelEditor');
  const boton = $('btnEditor');
  if (!panel) return;
  panel.hidden = false;
  if (boton) boton.setAttribute('aria-expanded', 'true');
  const marcar = () => panel.classList.add('editor-panel--abierto');
  if (window.requestAnimationFrame) window.requestAnimationFrame(marcar);
  else setTimeout(marcar, 10);
}

function cerrarPanelEditor() {
  const panel = $('panelEditor');
  const boton = $('btnEditor');
  if (!panel) return;
  panel.classList.remove('editor-panel--abierto');
  if (boton) boton.setAttribute('aria-expanded', 'false');
  setTimeout(() => { panel.hidden = true; }, 240);
}

function alternarPanelEditor() {
  const panel = $('panelEditor');
  if (!panel) return;
  if (panel.hidden) abrirPanelEditor();
  else cerrarPanelEditor();
}

function cambiarPestanaEditor(nombre) {
  document.querySelectorAll('.editor-tab').forEach((pestana) => {
    pestana.classList.toggle('editor-tab--activo', pestana.dataset.pestana === nombre);
    pestana.setAttribute('aria-selected', pestana.dataset.pestana === nombre ? 'true' : 'false');
  });
  ['textos', 'imagenes', 'carta', 'ajustes'].forEach((clave) => {
    const caja = $('editor' + clave.charAt(0).toUpperCase() + clave.slice(1));
    if (caja) caja.hidden = clave !== nombre;
  });
  if (nombre === 'imagenes') construirPestanaImagenes();  /* miniaturas frescas */
  if (nombre === 'carta') construirPestanaCarta();
  actualizarResumenEditor();
}

function restablecerTodoEditor() {
  [CLAVE_EDITOR_TEXTOS, CLAVE_EDITOR_IMAGENES, CLAVE_EDITOR_PRODUCTOS, CLAVE_EDITOR_CARTA]
    .forEach((clave) => {
      try { localStorage.removeItem(clave); } catch (error) { /* nada que borrar */ }
    });
  aplicarPersonalizacion();
  const filtro = $('buscadorTienda') ? $('buscadorTienda').value.trim() : '';
  pintarCatalogo(filtro);
  construirPanelEditor();
  mostrarAviso(' Listo: se restauró el diseño original de AMORA STUDIO.', 'info');
}

let editorListo = false;

function inicializarEditor() {
  if (editorListo) return;
  const boton = $('btnEditor');
  const panel = $('panelEditor');
  if (!boton || !panel) return;
  editorListo = true;

  construirPanelEditor();

  boton.addEventListener('click', alternarPanelEditor);
  $('btnCerrarEditor')?.addEventListener('click', cerrarPanelEditor);
  $('btnRestablecerTodo')?.addEventListener('click', restablecerTodoEditor);
  document.querySelectorAll('.editor-tab').forEach((pestana) => {
    pestana.addEventListener('click', () => cambiarPestanaEditor(pestana.dataset.pestana));
  });
  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && !panel.hidden) cerrarPanelEditor();
  });
}

/* ==========================================================================
   ESTILO DE LA CARTA + CÓDIGO QR (pestaña  Carta del editor)
   ========================================================================== */

const CLAVE_EDITOR_CARTA = 'amora_editor_carta';

const DEFECTO_CARTA = {
  paleta: 'oro',
  papel: 'crema',
  marco: 'doble',
  tipografia: 'georgia',
  ornamento: 'lunaria',
  monograma: 'A',
  qr: true,
  /* Por defecto el QR abre la PÁGINA PÚBLICA de la invitación (con diseño):
     así al escanearlo en cualquier celular se ve la carta. Si esa página no
     responde, la tarjeta cae sola al QR de texto (ver estadoQr). */
  qrModo: 'enlace',
  qrUrl: '',
  /* Número de WhatsApp del estudio, por si se elige la opción WhatsApp. */
  waTel: '529162389287',
  waMsj: ''
};

const OPCIONES_CARTA = {
  paleta: [
    ['oro', 'Dorado clásico'],
    ['champagne', 'Champagne'],
    ['rosa', 'Rosa romántico'],
    ['olivo', 'Olivo botánico'],
    ['azul', 'Azul noche'],
    ['vino', 'Vino'],
    ['negro', 'Blanco y negro']
  ],
  papel: [
    ['crema', 'Crema (original)'],
    ['blanco', 'Blanco'],
    ['rosa', 'Papel rosa'],
    ['kraft', 'Kraft rústico'],
    ['noche', 'Noche (fondo oscuro)']
  ],
  marco: [
    ['doble', 'Doble filete (original)'],
    ['liso', 'Liso'],
    ['sin', 'Sin marco']
  ],
  tipografia: [
    ['moderna', 'Arial (clara y fácil de leer)']
  ],
  ornamento: [
    ['lunaria', 'Lunaria ❦◆'],
    ['floral', 'Floral ✿✦'],
    ['estrella', 'Estrella ✦✧'],
    ['clasico', 'Clásico ◆'],
    ['ninguno', 'Sin adornos']
  ],
  qrModo: [
    ['texto', ' La invitación (texto completo · funciona sin internet)'],
    ['whatsapp', ' WhatsApp con el texto de la invitación'],
    ['enlace', ' Página de la invitación en línea (necesita internet)']
  ]
};

const ORNAMENTOS_CARTA = {
  lunaria: ['❦', '◆', '◆', '❦'],
  floral: ['✿', '✦', '✦', '✿'],
  estrella: ['✦', '✧', '✧', '✦'],
  clasico: ['◆', '◆', '◆', '◆'],
  ninguno: ['', '', '', '']
};

const PRESETS_CARTA = [
  { nombre: '✨ Clásico Dorado', valores: { paleta: 'oro', papel: 'crema', marco: 'doble', tipografia: 'georgia', ornamento: 'lunaria' } },
  { nombre: ' Champagne', valores: { paleta: 'champagne', papel: 'blanco', marco: 'doble', tipografia: 'palatino', ornamento: 'floral' } },
  { nombre: ' Rústico Kraft', valores: { paleta: 'olivo', papel: 'kraft', marco: 'liso', tipografia: 'moderna', ornamento: 'estrella' } },
  { nombre: ' Noche de estrellas', valores: { paleta: 'azul', papel: 'noche', marco: 'doble', tipografia: 'times', ornamento: 'estrella' } },
  { nombre: ' Romántico Rosa', valores: { paleta: 'rosa', papel: 'rosa', marco: 'doble', tipografia: 'palatino', ornamento: 'floral' } },
  { nombre: ' Elegante B/N', valores: { paleta: 'negro', papel: 'blanco', marco: 'liso', tipografia: 'times', ornamento: 'ninguno' } }
];

function leerEstiloCarta() {
  const guardado = leerObjetoEditor(CLAVE_EDITOR_CARTA);
  const estilo = Object.assign({}, DEFECTO_CARTA, guardado);
  if (guardado.qrModo === 'whatsapp' &&
      (!guardado.qrUrl || /trycloudflare\\.com/i.test(String(guardado.qrUrl)))) {
    estilo.qrModo = 'enlace';
    estilo.qrUrl = '';
  }
  return estilo;
}

function urlInvitacion() {
  try {
    return location.origin + location.pathname;
  } catch (error) {
    return 'http://localhost/AMORE/';
  }
}

/* ¿El enlace apunta a esta computadora? Si es así, ningún otro dispositivo
   podrá abrirlo (localhost solo existe en esta PC). */
function esEnlaceLocal(valor) {
  const texto = String(valor || '').trim();
  if (!texto) return true;
  return /^(https?:\/\/)?(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?([/?#].*)?$/i
    .test(texto);
}

/* Texto completo de la invitación, tal como se ve en la tarjeta. Es lo que
   lleva el QR por defecto: al escanearlo aparece la invitación en el celular
   sin necesitar internet ni hosting. */
function textoInvitacionQr() {
  const vivo = (selector) => {
    const elemento = document.querySelector(selector);
    return elemento ? elemento.textContent.replace(/\s+/g, ' ').trim() : '';
  };

  let novios = '';
  let dirige = '';
  let cuerpo = '';
  let detalle = '';
  let firma = '';

  const datos = leerDatosCarta();
  if (datos) {
    const texto = construirTextoCarta(datos);
    novios = datos.novios || '';
    dirige = texto.dirige;
    cuerpo = texto.cuerpo;
    detalle = texto.detalle;
    firma = texto.firma;
  } else {
    novios = vivo('#cartaTitulo');
    dirige = vivo('#cartaTarjeta .carta__linea');
    cuerpo = vivo('#cartaCuerpo');
    detalle = vivo('#cartaDetalle');
    firma = vivo('#cartaFirma');
  }

  /* Se compone como una tarjeta: corto (para que el QR tenga módulos
     grandes y el celular lo lea de volada) y sin emojis, porque algunos
     escáneres no saben leer UTF-8 de 4 bytes y no muestran nada. */
  const partes = [
    '* INVITACIÓN *',
    novios,
    dirige,
    fraseCorta(cuerpo, 120),
    detalle,
    firma,
    'AMORA STUDIO'
  ].filter((parte) => String(parte || '').trim() !== '');

  let texto = partes.join('\n\n').replace(/[ \t]+/g, ' ').trim();

  /* Un QR aguanta ~2300 bytes en modo medio: se recorta con corte limpio. */
  if (texto.length > 700) texto = recortar(texto, 697);
  return texto;
}

/* Devuelve la frase inicial (o el texto recortado en palabra completa). */
function fraseCorta(texto, max) {
  const limpio = String(texto || '').replace(/\s+/g, ' ').trim();
  if (!limpio || limpio.length <= max) return limpio;
  const parte = limpio.slice(0, max);
  const espacio = parte.lastIndexOf(' ');
  return (espacio > 40 ? parte.slice(0, espacio) : parte).trimEnd();
}

function recortar(texto, max) {
  const parte = texto.slice(0, max);
  const espacio = parte.lastIndexOf(' ');
  return (espacio > max - 60 ? parte.slice(0, espacio) : parte).trimEnd() + '…';
}

/* Dirección ACTUAL de la invitación pública. La escribe el lanzador
   (.herramientas/arrancar-publicacion.bat) cada vez que arranca el túnel,
   así el QR siempre apunta a la que está viva aunque cambie la dirección. */
let urlPublicaActual = 'https://effervescent-conkies-7809e9.netlify.app/';

function cargarUrlPublica() {
  /* Prioriza la URL pública del túnel/hosting configurada por el estudio.
     Si no existe, usa el dominio HTTPS actual (nunca localhost). */
  return fetch('./publica-url.txt', { cache: 'no-store' })
    .then((respuesta) => respuesta && respuesta.ok ? respuesta.text() : '')
    .catch(() => '')
    .then((texto) => {
      const lineaUrl = String(texto || '').split(/\r?\n/).map((linea) => linea.trim()).find((linea) => !linea.startsWith('#') && /^https?:\/\//i.test(linea));
      const configurada = lineaUrl ? lineaUrl.replace(/[)\]}>.,;]+$/, '') : '';
      try {
        if (esUrl(configurada) && !esEnlaceLocal(configurada)) {
          urlPublicaActual = new URL('./', configurada).href;
        } else {
          const actual = new URL('./', window.location.href);
          const local = /^(localhost|127\\.0\\.0\\.1|0\\.0\\.0\\.0)$/i.test(actual.hostname);
          urlPublicaActual = actual.protocol === 'https:' && !local ? actual.href : urlPublicaActual;
        }
      } catch (_) {
        /* Se conserva la URL por defecto: el QR debe dibujarse siempre. */
      }
      aplicarEstiloCarta();
      return urlPublicaActual;
    });
}

/* Contenido que realmente lleva el QR, según el modo elegido en  Carta.
   Lo usan la tarjeta y la ventana de impresión, para que no divergan. */
function crearEnlaceInvitacion(estilo) {
  const datos = leerDatosCarta();
  if (!datos) return '';
  try {
    const basePublica = urlPublicaActual || new URL('./', window.location.href).href;
    const destino = new URL('invitacion.html', basePublica);
    const local = /^(localhost|127\\.0\\.0\\.1|0\\.0\\.0\\.0)$/i.test(destino.hostname);
    if (destino.protocol !== 'https:' || local) return '';
    destino.searchParams.set('d', JSON.stringify({
      n: datos.novios || '',
      i: datos.invitado || '',
      f: datos.fecha || '',
      h: datos.hora || '17:00',
      l: datos.lugar || '',
      p: estilo.paleta || 'oro',
      pa: estilo.papel || 'crema',
      m: estilo.marco || 'doble',
      t: estilo.tipografia || 'georgia',
      o: estilo.ornamento || 'lunaria',
      s: estilo.monograma || 'A'
    }));
    return destino.href;
  } catch (_) {
    return '';
  }
}

function enlaceQrActual(estilo) {
  const modo = estilo.qrModo || DEFECTO_CARTA.qrModo;

  if (modo === 'whatsapp') {
    const digitos = String(estilo.waTel || '').replace(/\D/g, '');
    if (!digitos) return '';                       /* falta el número */
    const mensaje = String(estilo.waMsj || '').trim() || textoInvitacionQr();
    return 'https://wa.me/' + digitos + '?text=' + encodeURIComponent(mensaje);
  }

  if (modo === 'enlace') {
    /* Cada QR contiene su propia invitación (nombres, fecha, hora y lugar).
       Solo se habilita cuando el sitio ya está publicado en HTTPS. */
    return crearEnlaceInvitacion(estilo);
  }

  return textoInvitacionQr();                      /* modo por defecto */
}

/* Estado de la PÁGINA PÚBLICA (la que abre el celular al escanear).
   true = responde → el QR puede llevar la invitación con diseño.
   false = no responde → la tarjeta cae al QR de texto (nunca un QR muerto).
   Arranca en true para no tardar en dibujar el QR; la comprobación llega
   después y vuelve a pintar la tarjeta si hace falta. */
let publicacionResponde = true;
let publicacionVerificada = false;

/* Fija a mano el estado de la página pública (lo usan las pruebas y el
   botón "Reintentar" cuando no hay red). */
function fijarPublicacion(enLinea) {
  publicacionResponde = !!enLinea;
  publicacionVerificada = true;
  aplicarEstiloCarta();
  return publicacionResponde;
}

function comprobarPublicacion() {
  const destino = urlPublicaActual;
  if (typeof fetch !== 'function' || !esUrl(destino)) {
    publicacionResponde = true;
    publicacionVerificada = true;
    return Promise.resolve(true);
  }

  const control = typeof AbortController === 'function' ? new AbortController() : null;
  const reloj = control ? setTimeout(() => control.abort(), 6000) : null;

  /* Se consulta en modo no-cors: basta con saber si el servidor responde.
     Así el navegador no marca un error de CORS cuando el sitio público
     está caído o no expone cabeceras para este origen. */
  return fetch(destino, { cache: 'no-store', mode: 'no-cors', signal: control ? control.signal : undefined })
    .then((respuesta) => {
      if (reloj) clearTimeout(reloj);
      publicacionResponde = !!respuesta;
    })
    .catch(() => {
      if (reloj) clearTimeout(reloj);
      publicacionResponde = false;
    })
    .then(() => {
      publicacionVerificada = true;
      aplicarEstiloCarta();
      /* Si el panel está abierto, que también se entere. */
      const activo = document.activeElement;
      const dentroDelPanel = activo && activo.closest && activo.closest('#editorCarta');
      if (!dentroDelPanel) construirPestanaCarta();
      return publicacionResponde;
    });
}

/* Estado final del QR: si está utilizable y qué lleva dentro. */
function estadoQr(estilo) {
  const modo = estilo.qrModo || DEFECTO_CARTA.qrModo;
  const payload = enlaceQrActual(estilo);
  if (!payload) return { ok: false, motivo: modo === 'enlace' ? 'enlace' : 'numero', payload: '' };

  /* En modo "en línea" el payload debe ser una dirección de verdad: así
     nunca se dibuja un QR con texto a medias (p. ej. al teclear). */
  if (modo === 'enlace' && !esUrl(payload)) {
    return { ok: false, motivo: 'enlace', payload: payload };
  }

  if (esEnlaceLocal(payload)) return { ok: false, motivo: 'local', payload: payload };
  /* Aunque la comprobación de publicación falle, el QR se dibuja igual:
     nunca se sustituye por textos de aviso. */

  /* La página pública no responde (PC apagada o sin internet): en vez de
     un QR muerto, el QR lleva el TEXTO de la invitación. */
  if (modo === 'enlace' && !publicacionResponde &&
      payload === urlPublicaActual) {
    const respaldo = textoInvitacionQr();
    if (respaldo) return { ok: true, motivo: 'respaldo', payload: respaldo };
  }

  return { ok: true, motivo: '', payload: payload };
}

function esUrl(payload) {
  return /^https?:\/\//i.test(String(payload || ''));
}

/* ---------- Código QR (librería qrcode-generator, MIT) ------------------ */
function generarQrSvg(texto, tamanoDeseado) {
  if (typeof qrcode !== 'function' || !texto) return '';
  try {
    const qr = qrcode(0, 'M');          /* 0 = tamaño automático */
    qr.addData(texto);
    qr.make();
    const n = qr.getModuleCount();
    const margen = 4;                   /* zona de silencio (estándar QR) */
    const total = n + margen * 2;
    let modulo = '';
    for (let fila = 0; fila < n; fila++) {
      for (let columna = 0; columna < n; columna++) {
        if (qr.isDark(fila, columna)) {
          modulo += '<rect x="' + (columna + margen) + '" y="' + (fila + margen) +
            '" width="1" height="1"/>';
        }
      }
    }

    /* Cada módulo debe caer en PÍXELES ENTEROS: si el lado es múltiplo del
       número de módulos, los bordes salen nítidos y la cámara del celular
       los lee sin equivocarse (con fracciones de píxel se borran). */
    const deseado = tamanoDeseado || 156;
    const porModulo = Math.max(4, Math.round(deseado / total));
    const px = porModulo * total;

    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + total +
      '" width="' + px + '" height="' + px + '" shape-rendering="crispEdges" role="img" ' +
      'aria-label="Código QR">' +
      '<rect width="' + total + '" height="' + total + '" fill="#ffffff"/>' +
      '<g fill="#000000">' + modulo + '</g></svg>';
  } catch (error) {
    console.warn('[AMORA] No se pudo generar el QR:', error);
    return '';
  }
}

/* ---------- Aplicación del estilo a la tarjeta ------------------------- */
function aplicarEstiloCarta() {
  const tarjeta = $('cartaTarjeta');
  if (!tarjeta) return;
  const estilo = leerEstiloCarta();

  tarjeta.dataset.paleta = estilo.paleta;
  tarjeta.dataset.papel = estilo.papel;
  tarjeta.dataset.marco = estilo.marco;
  tarjeta.dataset.tipografia = estilo.tipografia;

  /* Ornamentos de las cuatro esquinas */
  const glifos = ORNAMENTOS_CARTA[estilo.ornamento] || ORNAMENTOS_CARTA.lunaria;
  tarjeta.querySelectorAll('.carta__esquina').forEach((esquina, indice) => {
    esquina.textContent = glifos[indice] || '';
  });

  /* Monograma del lacre */
  const sello = $('cartaSello');
  if (sello) {
    const letra = String(estilo.monograma || '').trim().slice(0, 2).toUpperCase();
    sello.textContent = letra || 'A';
  }

  /* Código QR — nunca puede quedar un código que no abra nada. */
  const caja = $('cartaQrCaja');
  const contenedor = $('cartaQr');
  const aviso = $('cartaQrAviso');
  const destino = $('cartaQrDestino');
  if (caja && contenedor) {
    const encendido = true; /* El QR siempre se muestra en la tarjeta. */
    const estado = estadoQr(estilo);
    const util = encendido && estado.ok;

    /* El recuadro SIEMPRE está: si el QR no puede dibujarse (apagado, sin
       número o enlace local) se explica dentro de la propia tarjeta. */
    caja.hidden = false;
    caja.classList.toggle('carta__qr--vacio', !util);
    contenedor.innerHTML = util ? generarQrSvg(estado.payload, 156) : '';

    if (aviso) {
      const respaldo = estado.motivo === 'respaldo';
      aviso.hidden = util && !respaldo;
      if (respaldo) {
        /* La página pública dejó de responder: el QR ya se cambió solo
           al texto de la invitación, y aquí se explica. */
        aviso.innerHTML = '<strong>⚠ Tu invitación pública no responde ahora.</strong> ' +
          'Mientras tanto el QR lleva el <strong>texto de la invitación</strong>, ' +
          'que se lee en cualquier celular sin internet.<br>Cuando vuelva a estar ' +
          'en línea, el QR vuelve a abrir la invitación con diseño:';
        const botonReintentar = document.createElement('button');
        botonReintentar.type = 'button';
        botonReintentar.className = 'carta__qr-boton';
        botonReintentar.textContent = ' Reintentar ahora';
        botonReintentar.addEventListener('click', () => {
          botonReintentar.textContent = ' Comprobando…';
          botonReintentar.disabled = true;
          comprobarPublicacion();
        });
        aviso.appendChild(botonReintentar);

        const ayudaRespaldo = document.createElement('span');
        ayudaRespaldo.className = 'carta__qr-ayuda';
        ayudaRespaldo.textContent = 'Nunca sale un QR que no abra: siempre lleva algo legible.';
        aviso.appendChild(ayudaRespaldo);
      } else if (!aviso.hidden) {
        /* Cuatro casos: apagado · falta número · falta enlace · enlace local.
           En todos se explica dentro de la tarjeta y se da un botón. */
        const caso = !encendido
          ? 'apagado'
          : estado.motivo === 'numero'
            ? 'numero'
            : estado.motivo === 'enlace'
              ? 'enlace'
              : estado.motivo === 'publicacion'
                ? 'publicacion'
                : 'local';

        const textos = {
          apagado: '<strong>Pausa El código QR está apagado en esta tarjeta.</strong> Puedes encenderlo abajo.',
          numero: '<strong>⚠ Falta el número: hasta entonces no se dibuja el QR.</strong> ' +
            'Estás en la opción <em>WhatsApp</em>.<br>Se arregla en un paso:',
          enlace: '<strong>La invitación necesita una dirección HTTPS pública.</strong> ' +
            'No puede usar localhost ni abrirse desde un archivo local. Publica el sitio y configura publica-url.txt antes de generar el QR.',
          publicacion: '<strong>La página pública no responde.</strong> Enciende el servidor de invitaciones y confirma que publica-url.txt tenga la URL HTTPS vigente. No se imprimirá un QR que lleve a una página caída.',
          local: '<strong>⚠ El QR no se dibuja porque no abriría en ningún celular.</strong> ' +
            'El enlace apunta a <em>localhost</em>, que solo existe en esta computadora.' +
            '<br>Se arregla en un paso:'
        };
        const botones = {
          apagado: ' Encender el código QR',
          numero: ' Escribir mi número de WhatsApp',
          enlace: ' Escribir el enlace de la invitación',
          publicacion: 'Volver a comprobar el enlace',
          local: ' Configurar qué abre el QR'
        };
        const ayudas = {
          apagado: 'Se vuelve a dibujar al instante, con la invitación dentro.',
          numero: 'Escribe tu número con código de país y el QR aparecerá aquí mismo.',
          enlace: 'Publica la invitación en HTTPS para que todos los teléfonos puedan abrirla.',
          publicacion: 'El enlace se comprueba automáticamente. Si cambió el túnel, actualiza publica-url.txt y vuelve a intentar.',
          local: 'Elige la invitación en texto o WhatsApp: funcionan sin internet.'
        };

        aviso.innerHTML = textos[caso];

        const botonArreglar = document.createElement('button');
        botonArreglar.type = 'button';
        botonArreglar.className = 'carta__qr-boton';
        botonArreglar.textContent = botones[caso];
        botonArreglar.addEventListener('click', () => {
          if (caso === 'publicacion') {
            botonArreglar.disabled = true;
            botonArreglar.textContent = 'Comprobando…';
            comprobarPublicacion().finally(() => { botonArreglar.disabled = false; });
            return;
          }
          if (caso === 'apagado') {
            guardarEstiloCarta({ qr: true });
            mostrarAviso(' Código QR encendido en la tarjeta.', 'info');
            return;
          }
          abrirPanelEditor();
          cambiarPestanaEditor('carta');
          setTimeout(() => {
            const cajaPanel = document.getElementById('editorCarta');
            const objetivo = caso === 'numero'
              ? cajaPanel?.querySelector('input[placeholder*="México"]')
              : Array.from(cajaPanel?.querySelectorAll('input[type="text"]') || [])
                  .find((entrada) => /tudominio/.test(entrada.placeholder || ''));
            (objetivo || cajaPanel?.querySelector('select'))?.focus();
          }, 350);
        });
        aviso.appendChild(botonArreglar);

        const pieAyuda = document.createElement('span');
        pieAyuda.className = 'carta__qr-ayuda';
        pieAyuda.textContent = ayudas[caso];
        aviso.appendChild(pieAyuda);
      }
    }

    if (destino) {
      destino.hidden = !util;
      if (util) {
        if (esUrl(estado.payload)) {
          destino.href = estado.payload;
          destino.textContent = 'Este QR abre: ' +
            estado.payload.replace(/^https?:\/\//, '') + '  ·  prueba aquí';
        } else {
          destino.removeAttribute('href');
          destino.textContent = 'Este QR lleva la invitación completa · ' +
            'se lee en cualquier celular sin internet';
        }
      }
    }

    /* Pie con instrucciones según lo que lleve el QR. */
    const pie = caja.querySelector('.carta__qr-pie');
    if (pie) {
      pie.textContent = util && !esUrl(estado.payload)
        ? 'Escanea con la cámara · si aparece “Texto tócalo'
        : 'Escanea el código con la cámara del celular';
    }

    /* Visor "qué lleva EXACTAMENTE el QR": sirve para comprobar en la
       computadora qué debe aparecer en el celular. */
    let botonVisor = caja.querySelector('#cartaQrVerTexto');
    let cajaTexto = caja.querySelector('#cartaQrTexto');
    if (!botonVisor) {
      botonVisor = document.createElement('button');
      botonVisor.type = 'button';
      botonVisor.id = 'cartaQrVerTexto';
      botonVisor.className = 'carta__qr-ver';
      botonVisor.setAttribute('aria-expanded', 'false');
      caja.appendChild(botonVisor);

      cajaTexto = document.createElement('pre');
      cajaTexto.id = 'cartaQrTexto';
      cajaTexto.className = 'carta__qr-texto';
      cajaTexto.hidden = true;
      caja.appendChild(cajaTexto);

      botonVisor.addEventListener('click', () => {
        const abierto = !cajaTexto.hidden;
        cajaTexto.hidden = abierto;
        botonVisor.setAttribute('aria-expanded', String(!abierto));
      });
    }

    /* Solo tiene sentido mostrarlo cuando el QR lleva texto (si lleva
       enlace, el enlace ya se ve en el recuadro de arriba). */
    const esTextoPlano = util && !esUrl(estado.payload);
    botonVisor.hidden = !esTextoPlano;
    if (esTextoPlano) {
      botonVisor.textContent = ' Ver el texto exacto que lleva el QR';
      cajaTexto.textContent = estado.payload;
    } else {
      cajaTexto.hidden = true;
      botonVisor.setAttribute('aria-expanded', 'false');
    }
  }
}

/* ---------- Revelado de secciones al hacer scroll ---------------------- */
let observadorRevelaciones = null;
const reveladosVistos = new WeakSet();

function activarRevelaciones() {
  if (!document.body || !('IntersectionObserver' in window)) return;

  if (!observadorRevelaciones) {
    document.body.classList.add('con-reveal');
    observadorRevelaciones = new IntersectionObserver((entradas) => {
      entradas.forEach((entrada) => {
        if (entrada.isIntersecting) {
          entrada.target.classList.add('revelado');
          observadorRevelaciones.unobserve(entrada.target);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px -70px 0px' });
  }

  const objetivos = '.hoja, .album, .titulo-seccion, .premio, .servicio, .producto, ' +
    '.acceso-tile, .compra-paso, .hero-cifra';

  document.querySelectorAll(objetivos).forEach((elemento) => {
    if (reveladosVistos.has(elemento)) return;
    reveladosVistos.add(elemento);

    const rect = elemento.getBoundingClientRect();
    const visibleAhora = rect.top < window.innerHeight && rect.bottom > 0;
    elemento.classList.add('revelar');
    /* Lo que ya se ve no parpadea: se marca resuelto en el mismo golpe. */
    if (visibleAhora) elemento.classList.add('revelado');
    else observadorRevelaciones.observe(elemento);
  });
}

/* ---------- Construcción de la pestaña  Carta ------------------------ */
function resumenGrupo(texto) {
  const resumen = document.createElement('summary');
  resumen.textContent = texto;
  return resumen;
}

function crearSelectorCarta(clave, etiqueta, valorActual, alCambiar) {
  const etiquetaCampo = document.createElement('label');
  etiquetaCampo.className = 'editor-campo';
  const titulo = document.createElement('span');
  titulo.className = 'editor-campo__titulo';
  titulo.textContent = etiqueta;
  const selector = document.createElement('select');
  selector.className = 'editor-campo__control';
  (OPCIONES_CARTA[clave] || []).forEach(([valor, texto]) => {
    const opcion = document.createElement('option');
    opcion.value = valor;
    opcion.textContent = texto;
    if (valor === valorActual) opcion.selected = true;
    selector.appendChild(opcion);
  });
  selector.addEventListener('change', () => alCambiar(selector.value));
  etiquetaCampo.append(titulo, selector);
  return etiquetaCampo;
}

function guardarEstiloCarta(parcial) {
  const guardado = leerObjetoEditor(CLAVE_EDITOR_CARTA);
  Object.assign(guardado, parcial);
  guardarObjetoEditor(CLAVE_EDITOR_CARTA, guardado);
  aplicarEstiloCarta();
}

function construirPestanaCarta() {
  const contenedor = $('editorCarta');
  if (!contenedor) return;
  contenedor.replaceChildren();
  const estilo = leerEstiloCarta();

  /* --- Estilos rápidos --- */
  const grupoPresets = document.createElement('details');
  grupoPresets.className = 'editor-grupo';
  grupoPresets.open = true;
  grupoPresets.appendChild(resumenGrupo('✨ Estilos rápidos (un clic)'));
  const cuerpoPresets = document.createElement('div');
  cuerpoPresets.className = 'editor-grupo__cuerpo';
  const malla = document.createElement('div');
  malla.className = 'editor-presets';
  PRESETS_CARTA.forEach((preset) => {
    const boton = document.createElement('button');
    boton.type = 'button';
    const activo = Object.keys(preset.valores).every((clave) => estilo[clave] === preset.valores[clave]);
    boton.className = 'editor-boton' + (activo ? ' editor-boton--activo' : '');
    boton.textContent = preset.nombre;
    boton.addEventListener('click', () => {
      guardarEstiloCarta(preset.valores);
      construirPestanaCarta();
      mostrarAviso(' Estilo aplicado: ' + preset.nombre, 'info');
    });
    malla.appendChild(boton);
  });
  const notaPresets = document.createElement('p');
  notaPresets.className = 'editor-nota';
  notaPresets.textContent = 'Cada estilo combina paleta, papel, marco, tipografía y adornos. ' +
    'Se aplica a la tarjeta al instante y también a la ventana de impresión.';
  cuerpoPresets.append(malla, notaPresets);
  grupoPresets.appendChild(cuerpoPresets);
  contenedor.appendChild(grupoPresets);

  /* --- Personalización fina --- */
  const grupo = document.createElement('details');
  grupo.className = 'editor-grupo';
  grupo.open = true;
  grupo.appendChild(resumenGrupo(' Personalizar'));
  const cuerpo = document.createElement('div');
  cuerpo.className = 'editor-grupo__cuerpo';

  ['paleta', 'papel', 'marco', 'tipografia', 'ornamento'].forEach((clave) => {
    cuerpo.appendChild(crearSelectorCarta(
      clave,
      { paleta: 'Paleta de colores', papel: 'Papel de la carta', marco: 'Marco',
        tipografia: 'Tipografía', ornamento: 'Ornamentos de esquina' }[clave],
      estilo[clave],
      (valor) => {
        guardarEstiloCarta({ [clave]: valor });
        construirPestanaCarta();
      }
    ));
  });

  /* Monograma del lacre */
  const campoMonograma = document.createElement('label');
  campoMonograma.className = 'editor-campo';
  const tituloMonograma = document.createElement('span');
  tituloMonograma.className = 'editor-campo__titulo';
  tituloMonograma.textContent = 'Monograma del lacre (1 o 2 letras)';
  const entradaMonograma = document.createElement('input');
  entradaMonograma.type = 'text';
  entradaMonograma.className = 'editor-campo__control';
  entradaMonograma.maxLength = 2;
  entradaMonograma.value = estilo.monograma || 'A';
  entradaMonograma.setAttribute('autocomplete', 'off');
  entradaMonograma.addEventListener('input', () => {
    guardarEstiloCarta({ monograma: entradaMonograma.value });
  });
  campoMonograma.append(tituloMonograma, entradaMonograma);
  cuerpo.appendChild(campoMonograma);

  grupo.appendChild(cuerpo);
  contenedor.appendChild(grupo);

  /* --- Código QR --- */
  /* --- Restablecer solo la carta --- */
  const grupoReset = document.createElement('details');
  grupoReset.className = 'editor-grupo';
  grupoReset.appendChild(resumenGrupo('↺ Restablecer'));
  const cuerpoReset = document.createElement('div');
  cuerpoReset.className = 'editor-grupo__cuerpo';
  const botonReset = document.createElement('button');
  botonReset.type = 'button';
  botonReset.className = 'editor-boton editor-boton--peligro';
  botonReset.textContent = '↺ Volver al diseño original de la carta';
  botonReset.addEventListener('click', () => {
    try { localStorage.removeItem(CLAVE_EDITOR_CARTA); } catch (error) { /* nada */ }
    aplicarEstiloCarta();
    construirPestanaCarta();
    mostrarAviso('↺ Carta restaurada con su diseño original.', 'info');
  });
  cuerpoReset.appendChild(botonReset);
  grupoReset.appendChild(cuerpoReset);
  contenedor.appendChild(grupoReset);
}

iniciarAplicacion();



