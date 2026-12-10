# Generador de mailing · EDUCON

La historia completa del proyecto (concepción, diseño, desarrollo y pruebas) está en [`docs/PROYECTO.md`](docs/PROYECTO.md).

Genera el correo de un programa de Educación Continuada (Universidad El Bosque) a partir de la URL pública del programa. Descarga un ZIP con el `.html` (para el ESP) y el `.txt` (versión texto plano).

## Uso

```bash
npm install
npm run dev          # http://localhost:3000
```

1. Elige la plantilla: **Default**, **Kids**, **Salud** o **Senior**.
2. Pega la URL del programa, p. ej. `https://www.unbosque.edu.co/educacion-continua/curso/…`, y pulsa **Generar correo**.
3. Revisa los avisos y corrige los datos en el formulario; la vista previa se actualiza en vivo (Escritorio 600 px / Móvil 375 px).
4. **Copiar para pegar en el correo** y pegar con Ctrl/Cmd+V en el cuerpo de un correo nuevo. También están **Descargar ZIP (HTML + TXT)** y **Copiar código HTML**.

### Pegar en Gmail y Outlook web

- **Gmail:** se pega tal cual.
- **Outlook web:** por defecto pega con *Combinar formato*, que cambia fuentes, tamaños y colores a Aptos 12 pt en negro. Después de pegar, en el botón **(Ctrl)** que aparece abajo elige **Mantener formato de origen**. Para no repetirlo en cada correo, en ese mismo menú está *Establecer como Pegar predeterminado*.
- La plantilla está hecha para sobrevivir al pegado: todo el estilo va inline, los botones llevan el fondo en la celda (`<td>`), los textos van en `<td>` + `<span>` y lo responsive no depende del `<head>` (contenedor con `max-width`, columnas en %). Al pegar no llegan el `<head>` ni los comentarios condicionales.
- **Modo oscuro:** el contenedor y cada celda blanca llevan `bgcolor="#FFFFFF"` y hay `color-scheme: light only`. Aun así, la app de Gmail en el celular y el modo oscuro de Outlook pueden invertir colores; eso no se puede impedir del todo desde el HTML.

## Variables de entorno

| Variable | Uso |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Origen público (dominio de Vercel) desde donde el correo carga logos e íconos (`/mail/default/*.png`). Si falta, se usa el origen del navegador. **Configúrala en Vercel** para que el HTML descargado apunte al dominio de producción. |

## Estructura

- `app/api/programa/route.ts` — POST `{ url }` → datos extraídos + avisos.
- `lib/scrape.ts` — extracción con cheerio (ver tabla abajo).
- `lib/templates/index.ts` — registro de plantillas del selector (`render` HTML + `renderText` TXT).
- `lib/templates/mailing/html.ts` — estructura única del correo: fondo blanco (exterior y contenedor), tablas, máximo 600 px, todo el estilo inline y pensado para pegarse en el redactor (ver arriba).
- `lib/templates/temas.ts` — look & feel por categoría (colores, logo, negrita del botón secundario). **Agregar una categoría = un tema nuevo + su carpeta de PNG.**
- `public/mail/<tema>/` — PNG @2x exportados de Figma (los clientes de correo no muestran SVG), mismos nombres de archivo en cada tema.
- `public/mail/default/` — nodos del frame `4123:1217`:
  `logo-header` 4123:1220 · `ic-facebook` 4123:1325 · `ic-instagram` 4123:1328 · `ic-youtube` 4123:1331 · `ic-linkedin` 4123:1336 ·
  `ic-modalidad` 4123:1246 · `ic-calendario` 4123:1251 · `ic-reloj` 4123:1271 · `ic-whatsapp` 4123:1239 · `ic-correo` 4124:1474 · `ic-reloj-contacto` 4123:1461.
- `public/mail/salud/` — frame `4130:1485`. El logo y las redes se recortan del export del header (`4130:1494`) porque sus nodos exportan con fondo blanco; los íconos de datos y contacto son `4130:1521`, `1526`, `1531`, `1553`, `1558`, `1563`.
- `public/mail/kids/` — frame `4130:1642`. Logo y redes recortados del export del header (`4130:1651`); íconos `4130:1678`, `1683`, `1688`, `1710`, `1715`, `1720`.
- `public/mail/senior/` — frame `4130:1819`. Logo (recortado a 364×42 para no cortar la "r") y redes del export del header (`4130:1828`); íconos `4130:1879`, `1884`, `1889`, `1911`, `1916`, `1921`.
  En todos los temas los íconos traen el fondo opaco de su tarjeta (blanco o `#F9F9F8`); si cambia el fondo en la plantilla, hay que volver a exportarlos.

## De dónde sale cada dato

| Campo | Fuente en la página |
|---|---|
| Título | `h1` sin el prefijo "Curso:" / `og:title` |
| Descripción | `meta[name=description]` |
| Banner | `picture source[media="(min-width: 1440px)"]` del hero / `og:image` |
| Modalidad | `p.coh-paragraph.title-tag` (etiqueta encima del título) |
| Inicio | tarjeta "Inicio de clases" / "Inicia" / "Clases" |
| Horario | tarjeta "Horarios de clases" (se quita la línea "NN horas") |
| Inversión COP | tarjeta "Inversión COP" |
| Inscripción | enlace "Inscribirme…" hacia artemisa (forzado a https) |
| Video ("Conoce más del programa") | `.coh-video video.coh-video-inner[src]` (YouTube, video o short; sin `?feature=`); si falta, el botón va a la página del programa con aviso |
| WhatsApp y correo | tarjeta `.card-adviser` del **Asistente Profesional** (teléfono junto a `.card-adviser__link-whatsapp`, `a[href^=mailto:]`); si falta, datos por defecto con aviso |
| Horario de atención | valor fijo del diseño (editable) |

El sitio (Drupal + Akamai) responde `Access denied.` si la petición no lleva User-Agent de navegador, por eso la extracción corre en el servidor.

## Pendiente

- Prueba de envío real (Gmail, Outlook desktop, Apple Mail).
