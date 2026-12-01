# Garbanzo negro

Juego de estimulación cognitiva para personas con Alzheimer, deterioro cognitivo leve o similares. Hermano de «Dicho y hecho».

En cada partida aparecen cuatro imágenes: tres son de la misma familia (por ejemplo, tres cubiertos) y una no encaja (un peine). Hay que tocar la que no encaja. Una ronda son 5 partidas.

No se puede perder: no hay tiempo, ni vidas, ni puntos. Si se toca una de la familia, se atenúa suavemente y se puede seguir probando. A partir del segundo intento aparece una pista («Fíjese: tres de ellas son cubiertos»). Al acertar, la tarjeta se marca en dorado y una frase explica por qué.

- HTML, CSS y JavaScript sin frameworks ni compilación.
- PWA instalable y que funciona sin conexión.
- Sin cuentas, anuncios ni analíticas. Solo se guarda en el dispositivo (`localStorage`) qué objetos y familias han salido hace poco, para no repetirlos.

## Archivos

```
index.html               Las tres pantallas (inicio, partida, cierre)
styles.css               Aspecto
ronda.js                 Cómo se prepara cada ronda y los textos de las explicaciones
app.js                   Funcionamiento de las pantallas, botón «Escuchar»
data/objetos.json        Familias y objetos
img/objetos/             Una ilustración SVG por objeto
fonts/                   Fraunces y Source Sans 3 (licencia SIL OFL, incluida)
icons/                   Logo e iconos (ver icons/LEEME.md)
manifest.webmanifest     Datos de la app instalable
sw.js                    Service worker: lo guarda todo para usarlo sin conexión
herramientas/comprobar.js  Revisa el banco de objetos y prueba miles de rondas
```

## Probarlo en el ordenador

El service worker necesita un servidor (no funciona abriendo el archivo con doble clic):

```sh
python3 -m http.server 8000
```

y abra `http://localhost:8000`.

## Publicarlo en GitHub Pages

En el repositorio de GitHub: **Settings → Pages → Build and deployment**, origen «Deploy from a branch», rama `main` y carpeta `/ (root)`. Todas las rutas son relativas, así que también funciona dentro de una subcarpeta (`usuario.github.io/garbanzo-negro/`).

## Cómo añadir objetos

Los objetos están en `data/objetos.json`, en la lista `objetos`. Para añadir uno, copie una línea y cámbiela:

```json
{ "id": "tenedor", "nombre": "Tenedor", "articulo": "el", "imagen": "img/objetos/tenedor.svg", "familias": ["cubiertos"] }
```

| Campo | Qué es |
|---|---|
| `id` | Nombre corto y único, en minúsculas, sin tildes ni espacios (use guiones: `llave-inglesa`). |
| `nombre` | Lo que se lee bajo la imagen, con mayúscula inicial. |
| `articulo` | `el`, `la`, `los` o `las`. Sirve para las explicaciones: «*El* tenedor, *la* cuchara y *el* cuchillo son cubiertos». |
| `imagen` | Ruta de la imagen. Puede ser un SVG o una foto (`.jpg`, `.webp`): basta con cambiar la ruta. Las fotos conviene que sean cuadradas, de unos 400 × 400 px y con fondo claro o transparente. |
| `familias` | Las familias a las que pertenece. Casi siempre una; la gallina, por ejemplo, está en `granja` y en `aves`. |

Elija objetos cotidianos que una persona mayor reconozca sin dudar, y evite los que puedan pertenecer a dos familias de forma discutible.

### Las ilustraciones

Las ilustraciones siguen un estilo común: lienzo de 160 × 160 (`viewBox="0 0 160 160"`), fondo transparente, contorno `#3B332D` de 3,5 de grosor con puntas redondeadas, colores planos y nada de caras ni ojos. Para que una nueva encaje, abra una existente parecida y úsela como plantilla.

## Cómo añadir familias

Las familias están al principio de `data/objetos.json`, en `familias`:

```json
"cubiertos": { "nombre": "Cubiertos", "frase": "son cubiertos", "ambitos": ["cocina", "corte"] }
```

| Campo | Qué es |
|---|---|
| `nombre` | Nombre de la familia. |
| `frase` | Cómo termina la explicación: «El tenedor, la cuchara y el cuchillo **son cubiertos**». También se usa en la pista: «Fíjese: tres de ellas **son cubiertos**». |
| `ambitos` | Etiquetas que evitan intrusos dudosos. **Un objeto nunca será el intruso de una familia con la que comparta algún ámbito.** |

Ejemplos de por qué existen los ámbitos: frutas, verduras y flores comparten `plantas`, así que nunca saldrá un tomate o un girasol entre frutas. Costura y herramientas comparten `taller` y `corte`, así que nunca saldrán unas tijeras entre herramientas. Cubiertos y utensilios de cocina comparten `cocina`. Si al añadir una familia duda de si un objeto de otra familia podría parecer «de la familia», dales un ámbito común.

Cada familia necesita al menos 5 objetos.

### Comprobar el banco de objetos

Después de cualquier cambio en `data/objetos.json`, ejecute:

```sh
node herramientas/comprobar.js
```

Revisa que el JSON es válido, que todas las imágenes existen, que cada familia tiene al menos 5 objetos y suficientes intrusos posibles, y genera 20 000 rondas para asegurarse de que ninguna repite familia u objeto ni tiene un intruso que comparta familia o ámbito con los otros tres. Al final muestra una ronda de ejemplo con sus explicaciones.

### Actualizar la app ya instalada

La app guarda una copia de todo para funcionar sin conexión y la renueva en segundo plano cada vez que se abre con internet; los cambios se ven la vez siguiente que se abre. Para forzar que todos los dispositivos descarguen la versión nueva, cambie `VERSION` al principio de `sw.js` (por ejemplo, de `'v1'` a `'v2'`). Las imágenes de `data/objetos.json` se guardan solas; si añade otro tipo de archivo (otra fuente, otro icono), añádalo a la lista `RECURSOS` de `sw.js`.

## Accesibilidad

- Texto base de 22 px; nombres de los objetos de 24 px o más. Zonas táctiles de 64 px como mínimo.
- Contraste AA o superior en todos los textos.
- Tarjetas y botones son `<button>` reales, con `aria-label` y navegables con el teclado. Los mensajes se anuncian a los lectores de pantalla.
- Botón «Escuchar»: lee la pregunta y los nombres de los cuatro objetos (y, tras acertar, la explicación) con una voz en español. Si el dispositivo no tiene voz en español, el botón no aparece.
- Respeta la opción del sistema «reducir movimiento».

## Créditos

- Fuentes: [Fraunces](https://github.com/undercasetype/Fraunces) y [Source Sans 3](https://github.com/adobe-fonts/source-sans) (Adobe), ambas con licencia SIL Open Font License 1.1 (ver `fonts/`).
- Ilustraciones y logo: propios del proyecto.
