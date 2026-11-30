(() => {
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(window.location.search);
  let data;
  try { data = JSON.parse(params.get('d') || 'null'); } catch (_) { data = null; }
  if (!data || !data.n || typeof data.n !== 'string') {
    $('inviteCard').hidden = true;
    $('inviteError').hidden = false;
    return;
  }
  const safe = (value, fallback='') => String(value || fallback).trim();
  const names = safe(data.n, 'Los novios');
  const guest = safe(data.i);
  const date = safe(data.f);
  const time = safe(data.h, '17:00');
  const place = safe(data.l, 'Lugar por confirmar');
  const months = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  let dateLabel = 'Fecha por confirmar';
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const [y,m,d] = date.split('-').map(Number);
    dateLabel = `${d} de ${months[m-1]} del ${y}`;
  }
  $('inviteNames').textContent = names;
  $('inviteGuest').textContent = guest ? `Estimada familia ${guest}:` : 'Estimado invitado:';
  $('inviteBody').textContent = `Con la bendición de nuestras familias y mucha ilusión, tenemos el honor de invitarte a celebrar nuestra boda. Será el ${dateLabel} a las ${time} h, en ${place}. Tu presencia es el mejor regalo que podemos recibir: queremos compartir contigo este momento y guardar cada instante en nuestro álbum AMORA.`;
  $('inviteDetails').textContent = `${dateLabel} · ${time} h · ${place}`;
  $('inviteSign').textContent = `Con cariño, ${names}`;
  $('inviteSeal').textContent = safe(data.s, 'A').slice(0,2).toUpperCase();
  const card = $('inviteCard');
  card.dataset.paleta = safe(data.p, 'oro');
  card.dataset.papel = safe(data.pa, 'crema');
  card.dataset.marco = safe(data.m, 'doble');
  card.dataset.tipografia = safe(data.t, 'georgia');
  const ornaments = {
    lunaria:['❧','❦','❦','❧'], floral:['✿','❀','❀','✿'],
    estrella:['✦','✧','✧','✦'], clasico:['❦','❦','❦','❦'],
    ninguno:['','','','']
  };
  const glyphs = ornaments[safe(data.o,'lunaria')] || ornaments.lunaria;
  card.querySelectorAll('.carta__esquina').forEach((el,i) => el.textContent = glyphs[i]);
  document.title = `Invitación de boda · ${names} | AMORA STUDIO`;
})();
