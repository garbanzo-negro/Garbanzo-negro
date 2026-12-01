/* Garbanzo negro — encontrar la imagen que no es de la familia */
(function () {
  'use strict';

  var Ronda = window.GarbanzoRonda;
  var CLAVE_RECIENTES = 'gn-recientes';
  var OBJETOS_RECORDADOS = 40; // unas dos rondas

  var reducirMovimiento = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function ms(n) { return reducirMovimiento ? 0 : n; }
  function esperar(n) { return new Promise(function (r) { setTimeout(r, ms(n)); }); }

  /* ---------- Almacenamiento: solo los objetos y familias que han salido hace poco ---------- */
  function leer(clave, porDefecto) {
    try {
      var v = localStorage.getItem(clave);
      return v ? JSON.parse(v) : porDefecto;
    } catch (e) { return porDefecto; }
  }
  function guardar(clave, valor) {
    try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) { /* sin almacenamiento */ }
  }

  var $ = function (id) { return document.getElementById(id); };

  /* ---------- Pantallas ---------- */
  var pantallaActual = $('pantalla-inicio');

  function mostrarPantalla(id, foco) {
    var siguiente = $(id);
    if (siguiente === pantallaActual) return Promise.resolve();
    var anterior = pantallaActual;
    pantallaActual = siguiente;
    anterior.classList.add('saliendo');
    return esperar(400).then(function () {
      anterior.hidden = true;
      anterior.classList.remove('saliendo');
      siguiente.classList.add('entrando');
      siguiente.hidden = false;
      window.scrollTo(0, 0);
      void siguiente.offsetWidth; // para que se aplique la transición de entrada
      siguiente.classList.remove('entrando');
      var f = foco ? $(foco) : siguiente.querySelector('[tabindex="-1"]');
      if (f) f.focus({ preventScroll: true });
    });
  }

  /* ---------- Voz (botón «Escuchar») ---------- */
  var voz = null;
  var hayVoz = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

  function elegirVoz() {
    var voces = window.speechSynthesis.getVoices() || [];
    var es = voces.filter(function (v) { return /^es([-_]|$)/i.test(v.lang); });
    voz = es.find(function (v) { return /^es[-_]ES$/i.test(v.lang) && v.localService; }) ||
          es.find(function (v) { return /^es[-_]ES$/i.test(v.lang); }) ||
          es[0] || null;
    // Si el navegador no tiene voz en español, el botón no se muestra.
    $('btn-escuchar').hidden = !voz;
  }
  if (hayVoz) {
    elegirVoz();
    if (typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', elegirVoz);
    } else {
      window.speechSynthesis.onvoiceschanged = elegirVoz;
    }
  }

  function decir(texto) {
    if (!voz) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(texto);
      u.voice = voz;
      u.lang = voz.lang;
      u.rate = 0.85;
      window.speechSynthesis.speak(u);
    } catch (e) { /* sin voz */ }
  }
  function callar() {
    if (hayVoz) { try { window.speechSynthesis.cancel(); } catch (e) {} }
  }

  /* ---------- Datos ---------- */
  var datos = null;

  function cargarDatos() {
    return fetch('data/objetos.json')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        if (!d || !d.familias || !Array.isArray(d.objetos)) throw new Error('formato');
        d.objetos = d.objetos.filter(function (o) {
          return o && o.id && o.nombre && o.imagen && Array.isArray(o.familias) &&
            o.familias.every(function (f) { return d.familias[f]; });
        });
        datos = d;
        // Precargar las imágenes para que aparezcan a la vez.
        datos.objetos.forEach(function (o) { var i = new Image(); i.src = o.imagen; });
      });
  }

  /* ---------- Ronda ---------- */
  var ronda = [];
  var indice = 0;
  var resuelta = false;
  var fallos = 0;
  var avanzando = false;

  function nuevaRonda() {
    callar();
    var rec = leer(CLAVE_RECIENTES, {});
    var objRec = Array.isArray(rec.objetos) ? rec.objetos : [];
    ronda = Ronda.generarRonda(datos, { objetosRecientes: objRec, familiasRecientes: rec.familias });
    if (!ronda.length) return;

    var ids = [];
    ronda.forEach(function (p) { p.tarjetas.forEach(function (o) { ids.push(o.id); }); });
    guardar(CLAVE_RECIENTES, {
      objetos: objRec.concat(ids).slice(-OBJETOS_RECORDADOS),
      familias: ronda.map(function (p) { return p.familia; })
    });

    indice = 0;
    prepararPartida();
    if (pantallaActual === $('pantalla-juego')) return;
    mostrarPantalla('pantalla-juego', 'pregunta');
  }

  function prepararPartida() {
    var partida = ronda[indice];
    resuelta = false;
    fallos = 0;
    avanzando = false;

    $('progreso').textContent = 'Partida ' + (indice + 1) + ' de ' + ronda.length;
    $('mensaje').textContent = '';
    $('zona-siguiente').hidden = true;

    var cuadricula = $('cuadricula');
    cuadricula.innerHTML = '';
    partida.tarjetas.forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tarjeta';
      b.setAttribute('aria-label', o.nombre);
      b.dataset.id = o.id;

      var img = document.createElement('img');
      img.src = o.imagen;
      img.alt = '';
      img.width = 160;
      img.height = 160;
      img.draggable = false;
      b.appendChild(img);

      var nombre = document.createElement('span');
      nombre.className = 'nombre';
      nombre.textContent = o.nombre;
      nombre.setAttribute('aria-hidden', 'true');
      b.appendChild(nombre);

      b.addEventListener('click', function () { elegir(b, o); });
      cuadricula.appendChild(b);
    });
  }

  function tarjetas() {
    return Array.prototype.slice.call($('cuadricula').querySelectorAll('.tarjeta'));
  }

  function elegir(boton, objeto) {
    if (resuelta || boton.getAttribute('aria-disabled') === 'true') return;
    var partida = ronda[indice];
    callar();

    if (objeto === partida.intruso) { acertar(boton, partida); return; }

    // Toque en una de la familia: se atenúa suavemente y se puede seguir probando.
    fallos++;
    boton.classList.add('apagada');
    boton.setAttribute('aria-disabled', 'true');
    boton.setAttribute('aria-label', objeto.nombre + ': es de la familia');

    var texto;
    if (fallos === 1) texto = 'Esa sí es de la familia. Pruebe con otra.';
    else if (fallos === 2) texto = 'Esa también es de la familia. ' + Ronda.pista(partida, datos);
    else texto = 'Esa también es de la familia. Solo queda una: esa es la que no encaja.';
    cambiarMensaje(texto);
  }

  function acertar(boton, partida) {
    resuelta = true;
    tarjetas().forEach(function (t) {
      t.setAttribute('aria-disabled', 'true');
      t.classList.remove('apagada'); // las tres de la familia vuelven a verse bien junto a la explicación
    });
    boton.classList.add('correcta');
    boton.setAttribute('aria-label', partida.intruso.nombre + ': es la que no encaja');

    cambiarMensaje(Ronda.explicacion(partida, datos), '¡Eso es!');

    var zona = $('zona-siguiente');
    zona.classList.add('entrando');
    zona.hidden = false;
    void zona.offsetWidth;
    zona.classList.remove('entrando');

    var btn = $('btn-siguiente');
    btn.focus({ preventScroll: true });
    btn.scrollIntoView({ block: 'nearest', behavior: reducirMovimiento ? 'auto' : 'smooth' });
  }

  function cambiarMensaje(texto, destacado) {
    var m = $('mensaje');
    m.textContent = '';
    if (destacado) {
      var s = document.createElement('strong');
      s.textContent = destacado;
      m.appendChild(s);
      m.appendChild(document.createTextNode(' '));
    }
    m.appendChild(document.createTextNode(texto));
  }

  function siguientePartida() {
    if (!resuelta || avanzando) return; // evita dobles pulsaciones
    avanzando = true;
    callar();
    if (indice + 1 >= ronda.length) { cerrarRonda(); return; }
    indice++;

    var cuadricula = $('cuadricula'), mensaje = $('mensaje');
    cuadricula.classList.add('cambiando');
    mensaje.classList.add('cambiando');
    $('zona-siguiente').hidden = true;
    esperar(400).then(function () {
      prepararPartida();
      window.scrollTo(0, 0);
      void cuadricula.offsetWidth;
      cuadricula.classList.remove('cambiando');
      mensaje.classList.remove('cambiando');
      $('pregunta').focus({ preventScroll: true });
    });
  }

  function cerrarRonda() {
    var ul = $('resumen');
    ul.innerHTML = '';
    ronda.forEach(function (p) {
      var li = document.createElement('li');
      var img = document.createElement('img');
      img.src = p.intruso.imagen;
      img.alt = '';
      img.width = 72;
      img.height = 72;
      li.appendChild(img);
      li.appendChild(document.createTextNode(p.intruso.nombre));
      ul.appendChild(li);
    });
    mostrarPantalla('pantalla-cierre');
  }

  /* ---------- Escuchar ---------- */
  function escuchar() {
    var partida = ronda[indice];
    if (!partida) return;
    if (resuelta) {
      decir('¡Eso es! ' + Ronda.explicacion(partida, datos));
      return;
    }
    var nombres = partida.tarjetas.map(function (o) { return o.nombre; }).join('. ');
    decir('¿Cuál no es de la familia? ' + nombres + '.');
  }

  /* ---------- Botones ---------- */
  $('btn-empezar').addEventListener('click', nuevaRonda);
  $('btn-otra').addEventListener('click', nuevaRonda);
  $('btn-volver').addEventListener('click', function () { mostrarPantalla('pantalla-inicio'); });
  $('btn-salir').addEventListener('click', function () { callar(); mostrarPantalla('pantalla-inicio'); });
  $('btn-siguiente').addEventListener('click', siguientePartida);
  $('btn-escuchar').addEventListener('click', escuchar);

  /* ---------- Arranque ---------- */
  cargarDatos().then(function () {
    $('btn-empezar').disabled = false;
    $('aviso-carga').textContent = '';
  }).catch(function () {
    $('aviso-carga').textContent = 'No se han podido cargar las imágenes del juego. Vuelva a abrir la aplicación con conexión a internet.';
  });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
