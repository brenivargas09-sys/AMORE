/* AMORA STUDIO · Experiencia integral y administración local (sin pagos ni servicios externos) */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const KEYS = {
    solicitudes: 'amora_integral_solicitudes_v1',
    pendientes: 'amora_integral_pendientes_v1',
    invitados: 'amora_integral_invitados_v1'
  };
  const leer = (key, fallback = []) => {
    try { const value = JSON.parse(localStorage.getItem(key) || 'null'); return value ?? fallback; }
    catch (_) { return fallback; }
  };
  const guardar = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (error) { console.error('[AMORA] No se pudo guardar localmente:', error); return false; }
  };
  const escaparFecha = (value) => {
    if (!value) return 'Sin fecha';
    const date = new Date(`${value}T12:00:00`);
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('es-MX', { dateStyle: 'long' }).format(date);
  };
  const texto = (tag, value, className) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = value;
    return node;
  };
  const obtenerServicios = () => Array.from(document.querySelectorAll('input[name="servicioAmora"]:checked')).map(input => input.value);

  const servicioInputs = document.querySelectorAll('input[name="servicioAmora"]');
  const resumen = $('resumenSeleccion');
  const actualizarResumen = () => {
    const servicios = obtenerServicios();
    if (resumen) resumen.textContent = servicios.length
      ? `Servicios seleccionados (${servicios.length}): ${servicios.join(' · ')}.`
      : 'Selecciona uno o más servicios para incluirlos en tu solicitud.';
  };
  servicioInputs.forEach(input => input.addEventListener('change', actualizarResumen));

  const formSolicitud = $('formSolicitudAmora');
  const feedback = $('solFeedback');
  const renderSolicitudes = () => {
    const solicitudes = leer(KEYS.solicitudes);
    const cont = $('listaSolicitudesAmora');
    const contador = $('contadorSolicitudesAmora');
    if (!cont) return;
    if (contador) contador.textContent = `${solicitudes.length} ${solicitudes.length === 1 ? 'solicitud guardada' : 'solicitudes guardadas'}`;
    cont.replaceChildren();
    if (!solicitudes.length) {
      cont.append(texto('p', 'Todavía no hay solicitudes guardadas.', 'lista-vacia'));
      return;
    }
    solicitudes.slice().reverse().forEach(item => {
      const card = document.createElement('article');
      card.className = 'solicitud-card';
      const top = document.createElement('div'); top.className = 'solicitud-card__top';
      const heading = document.createElement('div');
      heading.append(texto('h4', `${item.tipo} · ${item.nombre}`));
      heading.append(texto('small', `Registrada: ${new Date(item.creada).toLocaleString('es-MX')}`));
      const estado = document.createElement('select'); estado.className = 'solicitud-estado'; estado.setAttribute('aria-label', 'Estado de solicitud');
      ['Pendiente','En revisión','Contactada','Cerrada'].forEach(value => { const option = document.createElement('option'); option.value = value; option.textContent = value; option.selected = (item.estado || 'Pendiente') === value; estado.append(option); });
      estado.addEventListener('change', () => {
        const all = leer(KEYS.solicitudes); const found = all.find(row => row.id === item.id);
        if (found) { found.estado = estado.value; guardar(KEYS.solicitudes, all); }
      });
      top.append(heading, estado); card.append(top);
      card.append(texto('p', `Fecha del evento: ${escaparFecha(item.fecha)} · Invitados: ${item.invitados || 'No especificado'}`));
      card.append(texto('p', `Servicios: ${(item.servicios || []).join(', ') || 'Por definir'}`));
      if (item.presupuesto) card.append(texto('p', `Presupuesto estimado: ${item.presupuesto}`));
      if (item.correo || item.telefono) card.append(texto('p', `Contacto: ${[item.correo,item.telefono].filter(Boolean).join(' · ')}`));
      if (item.detalles) card.append(texto('p', `Detalles: ${item.detalles}`));
      const actions = document.createElement('div'); actions.className = 'solicitud-card__acciones';
      const print = texto('button', 'Imprimir solicitud', 'boton'); print.type = 'button'; print.addEventListener('click', () => imprimirSolicitud(item));
      const remove = texto('button', 'Eliminar', 'boton boton--discreto'); remove.type = 'button'; remove.addEventListener('click', () => {
        if (!window.confirm('¿Deseas eliminar esta solicitud de este dispositivo?')) return;
        guardar(KEYS.solicitudes, leer(KEYS.solicitudes).filter(row => row.id !== item.id)); renderSolicitudes();
      });
      actions.append(print, remove); card.append(actions); cont.append(card);
    });
  };
  const imprimirSolicitud = item => {
    const win = window.open('', '_blank');
    if (!win) { window.alert('El navegador bloqueó la ventana. Permite las ventanas emergentes para imprimir.'); return; }
    const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
    win.document.write(`<!doctype html><html lang="es"><meta charset="utf-8"><title>Solicitud AMORA STUDIO</title><style>body{font:16px Arial,sans-serif;max-width:760px;margin:40px auto;color:#342c2d;line-height:1.6}h1{color:#986c78}small{color:#766}section{border-top:1px solid #ddd;padding:12px 0}@media print{button{display:none}}</style><h1>AMORA STUDIO</h1><h2>Solicitud de cotización</h2><section><b>Contacto:</b> ${safe(item.nombre)}<br><b>Correo:</b> ${safe(item.correo || 'No indicado')}<br><b>Teléfono:</b> ${safe(item.telefono || 'No indicado')}</section><section><b>Evento:</b> ${safe(item.tipo)}<br><b>Fecha:</b> ${safe(escaparFecha(item.fecha))}<br><b>Invitados:</b> ${safe(item.invitados || 'No indicado')}<br><b>Presupuesto:</b> ${safe(item.presupuesto || 'Por definir')}</section><section><b>Servicios solicitados:</b><p>${safe((item.servicios || []).join(' · ') || 'Por definir')}</p></section><section><b>Detalles:</b><p>${safe(item.detalles || 'Sin detalles adicionales')}</p></section><p><small>Solicitud informativa. No representa reservación confirmada ni genera cobro.</small></p><button onclick="print()">Imprimir / Guardar PDF</button></html>`);
    win.document.close();
  };
  if (formSolicitud) formSolicitud.addEventListener('submit', event => {
    event.preventDefault();
    if (!formSolicitud.reportValidity()) return;
    const servicios = obtenerServicios();
    if (!servicios.length) { if (feedback) feedback.textContent = 'Selecciona al menos un servicio para continuar.'; return; }
    const item = {
      id: (crypto && crypto.randomUUID) ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      creada: new Date().toISOString(), estado: 'Pendiente',
      nombre: $('solNombre').value.trim(), correo: $('solCorreo').value.trim(), telefono: $('solTelefono').value.trim(),
      tipo: $('solTipo').value, fecha: $('solFecha').value, invitados: $('solInvitados').value,
      presupuesto: $('solPresupuesto').value, detalles: $('solDetalles').value.trim(), servicios
    };
    const solicitudes = leer(KEYS.solicitudes); solicitudes.push(item);
    if (!guardar(KEYS.solicitudes, solicitudes)) { if (feedback) feedback.textContent = 'No fue posible guardar. El almacenamiento del navegador puede estar lleno.'; return; }
    formSolicitud.reset(); actualizarResumen(); renderSolicitudes();
    if (feedback) feedback.textContent = 'Solicitud guardada en este dispositivo. Puedes consultarla en Administración local.';
    $('listaSolicitudesAmora')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('btnLimpiarSolicitud')?.addEventListener('click', () => { formSolicitud?.reset(); actualizarResumen(); if (feedback) feedback.textContent = ''; });
  $('btnExportarSolicitudesAmora')?.addEventListener('click', () => {
    const solicitudes = leer(KEYS.solicitudes);
    if (!solicitudes.length) { window.alert('Todavía no hay solicitudes para imprimir.'); return; }
    const win = window.open('', '_blank');
    if (!win) { window.alert('Permite las ventanas emergentes para generar la impresión.'); return; }
    const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
    const rows = solicitudes.map(item => `<article><h2>${safe(item.tipo)} · ${safe(item.nombre)}</h2><p><b>Estado:</b> ${safe(item.estado || 'Pendiente')} · <b>Fecha:</b> ${safe(escaparFecha(item.fecha))}</p><p><b>Servicios:</b> ${safe((item.servicios || []).join(', '))}</p><p><b>Contacto:</b> ${safe(item.correo || '')} ${safe(item.telefono || '')}</p><p>${safe(item.detalles || '')}</p></article>`).join('');
    win.document.write(`<!doctype html><html lang="es"><meta charset="utf-8"><title>Solicitudes AMORA STUDIO</title><style>body{font:15px Arial;max-width:850px;margin:35px auto;color:#342c2d}h1{color:#986c78}article{border:1px solid #ddd;padding:15px;margin:15px 0;break-inside:avoid}button{padding:10px}@media print{button{display:none}}</style><h1>AMORA STUDIO · Solicitudes locales</h1>${rows}<button onclick="print()">Imprimir / Guardar PDF</button></html>`); win.document.close();
  });
  renderSolicitudes();

  // Pendientes privados del organizador
  const renderPendientes = () => {
    const list = $('listaPendientesAmora'); if (!list) return;
    const items = leer(KEYS.pendientes); list.replaceChildren();
    items.forEach(item => {
      const li = document.createElement('li'); li.className = item.done ? 'completado' : '';
      const label = document.createElement('label'); const check = document.createElement('input'); check.type = 'checkbox'; check.checked = !!item.done;
      check.addEventListener('change', () => { const all = leer(KEYS.pendientes); const row = all.find(x => x.id === item.id); if (row) { row.done = check.checked; guardar(KEYS.pendientes, all); renderPendientes(); } });
      label.append(check, texto('span', item.text));
      const del = texto('button', '×', 'lista-eliminar'); del.type = 'button'; del.setAttribute('aria-label','Eliminar pendiente'); del.addEventListener('click', () => { guardar(KEYS.pendientes, leer(KEYS.pendientes).filter(x => x.id !== item.id)); renderPendientes(); });
      li.append(label, del); list.append(li);
    });
  };
  $('formPendienteAmora')?.addEventListener('submit', event => {
    event.preventDefault(); const input = $('nuevoPendienteAmora'); const value = input.value.trim(); if (!value) return;
    const items = leer(KEYS.pendientes); items.push({ id: Date.now(), text: value, done: false }); guardar(KEYS.pendientes, items); input.value = ''; renderPendientes();
  });
  renderPendientes();

  // Invitados y confirmación manual
  const renderInvitados = () => {
    const list = $('listaInvitadosAmora'); if (!list) return;
    const items = leer(KEYS.invitados); list.replaceChildren();
    const confirmed = items.filter(x => x.confirmed).length;
    const counter = $('contadorInvitadosAmora'); if (counter) counter.textContent = `${items.length} ${items.length === 1 ? 'invitado' : 'invitados'} · ${confirmed} confirmados`;
    items.forEach(item => {
      const li = document.createElement('li'); li.className = item.confirmed ? 'completado' : '';
      const label = document.createElement('label'); const check = document.createElement('input'); check.type = 'checkbox'; check.checked = !!item.confirmed; check.setAttribute('aria-label', `Confirmación de ${item.name}`);
      check.addEventListener('change', () => { const all = leer(KEYS.invitados); const row = all.find(x => x.id === item.id); if (row) { row.confirmed = check.checked; guardar(KEYS.invitados, all); renderInvitados(); } });
      label.append(check, texto('span', item.name));
      const del = texto('button', '×', 'lista-eliminar'); del.type = 'button'; del.setAttribute('aria-label','Eliminar invitado'); del.addEventListener('click', () => { guardar(KEYS.invitados, leer(KEYS.invitados).filter(x => x.id !== item.id)); renderInvitados(); });
      li.append(label, del); list.append(li);
    });
  };
  $('formInvitadoAmora')?.addEventListener('submit', event => {
    event.preventDefault(); const input = $('nuevoInvitadoAmora'); const value = input.value.trim(); if (!value) return;
    const items = leer(KEYS.invitados); items.push({ id: Date.now() + Math.random(), name: value, confirmed: false }); guardar(KEYS.invitados, items); input.value = ''; renderInvitados();
  });
  renderInvitados();

  // Fecha mínima: hoy, según la hora local del dispositivo.
  const dateInput = $('solFecha');
  if (dateInput) { const now = new Date(); const localToday = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0,10); dateInput.min = localToday; }
})();
