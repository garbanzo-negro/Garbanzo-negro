/* Garbanzo negro — preparación de las partidas de una ronda.
   No usa nada del navegador, así que también se puede comprobar con Node
   (ver «Comprobar el banco de objetos» en el README). */
(function (raiz) {
  'use strict';

  var PARTIDAS_POR_RONDA = 5;

  function barajar(lista, azar) {
    var a = lista.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(azar() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function comoConjunto(lista) {
    var c = {};
    (Array.isArray(lista) ? lista : []).forEach(function (x) { c[x] = true; });
    return c;
  }

  function perteneceA(objeto, familiaId) {
    return objeto.familias.indexOf(familiaId) !== -1;
  }

  /* Un objeto puede ser el intruso de una familia solo si no pertenece a ella
     y ninguna de sus familias comparte «ámbito» con ella.
     Los ámbitos agrupan familias cercanas (frutas y verduras, ropa y costura…)
     para que nunca haya casos dudosos, como un tomate entre frutas
     o unas tijeras entre herramientas. */
  function esIntrusoValido(objeto, familiaId, familias) {
    if (perteneceA(objeto, familiaId)) return false;
    var prohibidos = familias[familiaId].ambitos;
    return objeto.familias.every(function (f) {
      var fam = familias[f];
      if (!fam) return false;
      return fam.ambitos.every(function (a) { return prohibidos.indexOf(a) === -1; });
    });
  }

  /* Primero los que no han salido hace poco (barajados), después los demás (barajados). */
  function conPreferencia(lista, recientes, azar) {
    var nuevos = lista.filter(function (o) { return !recientes[o.id]; });
    var vistos = lista.filter(function (o) { return recientes[o.id]; });
    return barajar(nuevos, azar).concat(barajar(vistos, azar));
  }

  /* Devuelve una lista de partidas: { familia, miembros[3], intruso, tarjetas[4] }.
     En una misma ronda no se repite ninguna familia ni ningún objeto. */
  function generarRonda(datos, opciones) {
    opciones = opciones || {};
    var azar = opciones.azar || Math.random;
    var cuantas = opciones.partidas || PARTIDAS_POR_RONDA;
    var objRecientes = comoConjunto(opciones.objetosRecientes);
    var famRecientes = comoConjunto(opciones.familiasRecientes);
    var familias = datos.familias;
    var objetos = datos.objetos;

    var jugables = Object.keys(familias).filter(function (f) {
      return objetos.filter(function (o) { return perteneceA(o, f); }).length >= 3;
    });
    // Las familias de la ronda anterior, al final de la cola.
    var orden = barajar(jugables.filter(function (f) { return !famRecientes[f]; }), azar)
      .concat(barajar(jugables.filter(function (f) { return famRecientes[f]; }), azar));

    var usados = {};
    var familiasDeIntrusos = {};
    var partidas = [];

    for (var k = 0; k < orden.length && partidas.length < cuantas; k++) {
      var f = orden[k];
      var libres = objetos.filter(function (o) { return !usados[o.id] && perteneceA(o, f); });
      if (libres.length < 3) continue;
      var miembros = conPreferencia(libres, objRecientes, azar).slice(0, 3);

      var candidatos = objetos.filter(function (o) {
        return !usados[o.id] && esIntrusoValido(o, f, familias);
      });
      if (!candidatos.length) continue;

      // Mejor un intruso que no haya salido hace poco y de una familia que aún no haya dado intruso.
      var peso = function (o) {
        var p = objRecientes[o.id] ? 2 : 0;
        if (o.familias.some(function (x) { return familiasDeIntrusos[x]; })) p += 1;
        return p;
      };
      var intruso = barajar(candidatos, azar).reduce(function (mejor, o) {
        return peso(o) < peso(mejor) ? o : mejor;
      });

      miembros.concat([intruso]).forEach(function (o) { usados[o.id] = true; });
      intruso.familias.forEach(function (x) { familiasDeIntrusos[x] = true; });

      partidas.push({
        familia: f,
        miembros: miembros,
        intruso: intruso,
        tarjetas: barajar(miembros.concat([intruso]), azar)
      });
    }
    return partidas;
  }

  /* ---------- Textos ---------- */
  function conArticulo(o) {
    return o.articulo + ' ' + o.nombre.toLowerCase();
  }
  function mayuscula(texto) {
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  }
  function enumerar(lista) {
    if (lista.length < 2) return lista.join('');
    return lista.slice(0, -1).join(', ') + ' y ' + lista[lista.length - 1];
  }

  /* «El tenedor, la cuchara y el cuchillo son cubiertos. El peine no.»
     Los tres de la familia, en el orden en que aparecen en pantalla. */
  function explicacion(partida, datos) {
    var miembros = partida.tarjetas.filter(function (o) { return o !== partida.intruso; });
    return mayuscula(enumerar(miembros.map(conArticulo))) + ' ' +
      datos.familias[partida.familia].frase + '. ' +
      mayuscula(conArticulo(partida.intruso)) + ' no.';
  }

  /* Ayuda que aparece a partir del segundo intento. */
  function pista(partida, datos) {
    return 'Fíjese: tres de ellas ' + datos.familias[partida.familia].frase + '.';
  }

  var api = {
    PARTIDAS_POR_RONDA: PARTIDAS_POR_RONDA,
    generarRonda: generarRonda,
    esIntrusoValido: esIntrusoValido,
    explicacion: explicacion,
    pista: pista
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else raiz.GarbanzoRonda = api;
})(this);
