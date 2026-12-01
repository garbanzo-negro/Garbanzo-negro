# Garbanzo negro — logo (variante 1b «Tres grandes»)

Tres garbanzos en fila; el del centro es negro. Misma familia visual que Dicho y hecho.

## Archivos

| Archivo | Uso |
|---|---|
| `logo.svg` | Logo principal con esquinas redondeadas (pantalla de inicio, portada de Almanaque) |
| `logo-1024.png` | El mismo logo en PNG grande |
| `logo-cuadrado.svg` | Versión sin esquinas redondeadas (de aquí salen los iconos PWA) |
| `logo-transparente.svg` | Solo los garbanzos, sin fondo (para usar sobre cualquier color) |
| `logo-maskable.svg` | Versión con más margen para iconos «maskable» de Android |
| `icon-192.png`, `icon-512.png` | Iconos del manifest de la PWA |
| `icon-maskable-512.png` | Icono maskable del manifest |
| `apple-touch-icon.png` | Icono de 180 px para iPhone/iPad |
| `favicon.svg`, `favicon-32.png` | Favicon |

## Colores

- Fondo crema: `#FBF8F1` (fondo general de la familia: `#F5EFE3`)
- Garbanzo dorado: `#DDB872`, contorno `#9C7535`
- Garbanzo negro: `#26211E`, raya `#7A6E64`
- Azul de la familia (Dicho y hecho): `#2F4A6B`
- Tipografía de títulos usada en las pruebas: Fraunces (Google Fonts)

## Instrucciones para Claude Code

1. Copiar todos los archivos a la carpeta `icons/` del proyecto Garbanzo negro.
2. En el `<head>` de `index.html`:

```html
<link rel="icon" href="icons/favicon.svg" type="image/svg+xml">
<link rel="icon" href="icons/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="theme-color" content="#F5EFE3">
```

3. En `manifest.webmanifest`:

```json
"icons": [
  { "src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
  { "src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png" },
  { "src": "icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
],
"background_color": "#F5EFE3",
"theme_color": "#F5EFE3"
```

4. Usar `logo.svg` en la pantalla de inicio del juego y en la tarjeta del juego en Almanaque.
