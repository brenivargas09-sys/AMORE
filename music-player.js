/* AMORA STUDIO · reproductor global con audio local y controles propios. */
(() => {
  'use strict';
  const tracks = [
    { title: 'Te esperaba', artist: 'Carlos Rivera', src: './musica/te-esperaba.m4a' },
    { title: 'Todo cambió', artist: 'Camila', src: './musica/todo-cambio.m4a' },
    { title: '¿Qué más puedo pedir?', artist: 'Carín León', src: './musica/que-mas-puedo-pedir.m4a' },
    { title: 'Solo con verte', artist: 'Banda MS', src: './musica/banda-ms-solo-con-verte.mp4' }
  ];
  let index = 0;
  const $ = id => document.getElementById(id);
  const panel = $('amoraMusicPanel');
  if (!panel) return;
  const audio = $('amoraMusicAudio');
  const title = $('amoraMusicTitle');
  const subtitle = $('amoraMusicSubtitle');
  const artist = $('amoraMusicArtist');
  const play = $('amoraMusicPlay');
  const playIcon = $('amoraMusicPlayIcon');
  const playLabel = $('amoraMusicPlayLabel');
  const seek = $('amoraMusicSeek');
  const current = $('amoraMusicCurrent');
  const duration = $('amoraMusicDuration');
  const format = value => {
    if (!Number.isFinite(value)) return '0:00';
    const m = Math.floor(value / 60), s = Math.floor(value % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };
  function render() {
    title.textContent = tracks[index].title;
    artist.textContent = tracks[index].artist;
    subtitle.textContent = 'Reproducción directa · incluida en AMORA';
    document.querySelectorAll('[data-amora-track]').forEach((el, i) => {
      el.setAttribute('aria-current', i === index ? 'true' : 'false');
      el.classList.toggle('is-active', i === index);
    });
    seek.value = '0'; current.textContent = '0:00'; duration.textContent = '0:00';
    updatePlayState();
  }
  function updatePlayState() {
    const playing = !audio.paused && !audio.ended;
    playIcon.textContent = playing ? 'Ⅱ' : '▶';
    playLabel.textContent = playing ? 'Pausar' : 'Reproducir';
    play.setAttribute('aria-label', playing ? 'Pausar canción' : 'Reproducir canción');
  }
  function selectTrack(next) {
    const wasPlaying = !audio.paused;
    audio.pause();
    index = (next + tracks.length) % tracks.length;
    audio.src = tracks[index].src;
    audio.load();
    render();
    if (wasPlaying) audio.play().catch(() => { subtitle.textContent = 'Pulsa reproducir para escuchar'; });
  }
  audio.src = tracks[index].src;
  audio.volume = 0.75;
  $('amoraMusicPrev').addEventListener('click', () => selectTrack(index - 1));
  $('amoraMusicNext').addEventListener('click', () => selectTrack(index + 1));
  document.querySelectorAll('[data-amora-track]').forEach(el => el.addEventListener('click', () => selectTrack(Number(el.dataset.amoraTrack))));
  play.addEventListener('click', () => {
    if (audio.paused) audio.play().catch(() => { subtitle.textContent = 'No se pudo reproducir. Intenta nuevamente.'; });
    else audio.pause();
  });
  audio.addEventListener('play', updatePlayState);
  audio.addEventListener('pause', updatePlayState);
  audio.addEventListener('ended', updatePlayState);
  audio.addEventListener('loadedmetadata', () => { duration.textContent = format(audio.duration); });
  audio.addEventListener('timeupdate', () => {
    current.textContent = format(audio.currentTime);
    seek.value = audio.duration ? String((audio.currentTime / audio.duration) * 100) : '0';
  });
  seek.addEventListener('input', () => { if (audio.duration) audio.currentTime = (Number(seek.value) / 100) * audio.duration; });
  $('amoraMusicVolume').addEventListener('input', e => { audio.volume = Number(e.target.value); });
  $('amoraMusicClose').addEventListener('click', () => { audio.pause(); panel.hidden = true; $('amoraMusicReopen').hidden = false; });
  $('amoraMusicReopen').addEventListener('click', () => { panel.hidden = false; $('amoraMusicReopen').hidden = true; });
  render();
})();
