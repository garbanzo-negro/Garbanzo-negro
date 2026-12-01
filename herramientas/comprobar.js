/* Comprueba el banco de objetos y genera muchas rondas para asegurarse de que todas cumplen las reglas.
   Uso, desde la carpeta del proyecto:  node herramientas/comprobar.js            */
'use strict';
const fs = require('fs');
const path = require('path');
const Ronda = require('../ronda.js');

const raiz = path.join(__dirname, '..');
const datos = JSON.parse(fs.readFileSync(path.join(raiz, 'data/objetos.json'), 'utf8'));
const errores = [];
const error = (m) => errores.push(m);

/* 1. El banco */
const ids = new Set();
for (const o of datos.objetos) {
  if (ids.has(o.id)) error(`Objeto repetido: ${o.id}`);
  ids.add(o.id);
  if (!/^[a-z0-9-]+$/.test(o.id)) error(`${o.id}: el id solo puede llevar minúsculas sin tildes, números y guiones`);
  if (!o.nombre) error(`${o.id}: falta el nombre`);
  if (!['el', 'la', 'los', 'las'].includes(o.articulo)) error(`${o.id}: el artículo debe ser el, la, los o las`);
  if (!o.imagen || !fs.existsSync(path.join(raiz, o.imagen))) error(`${o.id}: no existe la imagen ${o.imagen}`);
  if (!Array.isArray(o.familias) || !o.familias.length) error(`${o.id}: no tiene familias`);
  else o.familias.forEach((f) => { if (!datos.familias[f]) error(`${o.id}: la familia «${f}» no está definida`); });
}
for (const [id, f] of Object.entries(datos.familias)) {
  const n = datos.objetos.filter((o) => o.familias.includes(id)).length;
  if (n < 5) error(`Familia ${id}: tiene ${n} objetos (mínimo 5)`);
  if (!f.nombre || !f.frase) error(`Familia ${id}: falta nombre o frase`);
  if (!Array.isArray(f.ambitos) || !f.ambitos.length) error(`Familia ${id}: faltan los ámbitos`);
  const intrusos = datos.objetos.filter((o) => Ronda.esIntrusoValido(o, id, datos.familias)).length;
  if (intrusos < 10) error(`Familia ${id}: solo tiene ${intrusos} intrusos posibles`);
}

/* 2. Muchas rondas */
const RONDAS = 20000;
let recientes = { objetos: [], familias: [] };
for (let r = 0; r < RONDAS; r++) {
  const ronda = Ronda.generarRonda(datos, { objetosRecientes: recientes.objetos, familiasRecientes: recientes.familias });
  if (ronda.length !== Ronda.PARTIDAS_POR_RONDA) { error(`Ronda ${r}: ${ronda.length} partidas`); continue; }
  const famRonda = new Set(), objRonda = new Set();
  for (const p of ronda) {
    if (famRonda.has(p.familia)) error(`Ronda ${r}: familia repetida ${p.familia}`);
    famRonda.add(p.familia);
    if (p.tarjetas.length !== 4) error(`Ronda ${r}: ${p.tarjetas.length} tarjetas`);
    for (const o of p.tarjetas) {
      if (objRonda.has(o.id)) error(`Ronda ${r}: objeto repetido ${o.id}`);
      objRonda.add(o.id);
    }
    if (!p.miembros.every((o) => o.familias.includes(p.familia))) error(`Ronda ${r}: miembro fuera de ${p.familia}`);
    if (!Ronda.esIntrusoValido(p.intruso, p.familia, datos.familias)) error(`Ronda ${r}: intruso dudoso ${p.intruso.id} en ${p.familia}`);
    // El intruso no puede compartir ninguna familia con los otros tres
    if (p.miembros.some((m) => m.familias.some((f) => p.intruso.familias.includes(f)))) error(`Ronda ${r}: ${p.intruso.id} comparte familia con los demás`);
  }
  const ids = ronda.flatMap((p) => p.tarjetas.map((o) => o.id));
  recientes = { objetos: recientes.objetos.concat(ids).slice(-40), familias: ronda.map((p) => p.familia) };
}

/* 3. Ejemplo de textos */
const ejemplo = Ronda.generarRonda(datos);
console.log('Ejemplo de ronda:');
ejemplo.forEach((p, i) => console.log(`  ${i + 1}. ${p.tarjetas.map((o) => o.nombre).join(' · ')}\n     → ${Ronda.explicacion(p, datos)}`));

const unicos = [...new Set(errores)];
if (unicos.length) {
  console.error(`\n${unicos.length} problemas:`);
  unicos.slice(0, 50).forEach((e) => console.error('  - ' + e));
  process.exit(1);
}
console.log(`\nTodo bien: ${datos.objetos.length} objetos, ${Object.keys(datos.familias).length} familias, ${RONDAS} rondas comprobadas.`);
