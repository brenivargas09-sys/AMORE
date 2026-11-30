/* ============================================================================
   AMORA STUDIO · Tema compartido para login y paneles
   Hereda la preferencia guardada en la portada y permite cambiarla aquí.
   ============================================================================ */
(function () {
  'use strict';

  var CLAVE = 'amora-tema';

  function leerPreferencia() {
    try { return localStorage.getItem(CLAVE) || ''; } catch (error) { return ''; }
  }

  /* Se ejecuta en <head>: aplica el tema antes de pintar para evitar destellos. */
  if (leerPreferencia() === 'oscuro') {
    document.documentElement.setAttribute('data-tema', 'oscuro');
  }

  function iniciar() {
    var boton = document.getElementById('btnTemaCuenta');
    var icono = document.getElementById('iconoTemaCuenta');
    var texto = document.getElementById('textoTemaCuenta');
    var meta = document.querySelector('meta[name="theme-color"]');

    function actualizar() {
      var oscuro = document.documentElement.getAttribute('data-tema') === 'oscuro';
      if (boton) {
        boton.setAttribute('aria-pressed', oscuro ? 'true' : 'false');
        boton.setAttribute('aria-label', oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
      }
      if (icono) icono.textContent = oscuro ? '☀' : '☾';
      if (texto) texto.textContent = oscuro ? 'Modo claro' : 'Modo oscuro';
      if (meta) meta.setAttribute('content', oscuro ? '#17151a' : '#352a35');
    }

    if (boton) {
      boton.addEventListener('click', function () {
        var oscuro = document.documentElement.getAttribute('data-tema') === 'oscuro';
        if (oscuro) document.documentElement.removeAttribute('data-tema');
        else document.documentElement.setAttribute('data-tema', 'oscuro');
        try { localStorage.setItem(CLAVE, oscuro ? 'claro' : 'oscuro'); } catch (error) {}
        actualizar();
      });
    }

    actualizar();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
