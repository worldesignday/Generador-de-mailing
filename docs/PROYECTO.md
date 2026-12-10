# Generador de mailing EDUCON — documentación del proyecto

**División de Educación Continuada · Universidad El Bosque**
Centro de Diseño · septiembre – octubre de 2026

Este documento cuenta el proyecto desde que se concibió hasta su estado actual: el objetivo, las decisiones de arquitectura, cómo se construyó cada pieza, cómo se probó, qué se encontró en las pruebas y qué queda pendiente. Para el uso diario de la herramienta, ver `README.md`.

---

## 1. Concepción

### 1.1 El problema
Cada programa de Educación Continuada (cursos, diplomados, eventos) se promociona con un mailing que se armaba a mano a partir de la página pública del programa en `unbosque.edu.co`. El proceso era:

- **repetitivo:** los mismos bloques se copiaban para cada programa;
- **propenso a errores:** fechas, precios y enlaces se transcribían a mano;
- **inconsistente con el diseño:** cada pieza se desviaba un poco de la propuesta gráfica.

### 1.2 La propuesta
Una herramienta interna, en la línea de la que ya existe en `educon.cdc.cool/programa`, que:

1. **reciba la URL** del programa y **extraiga** de la página toda la información del correo;
2. permita **elegir una plantilla** según la categoría del programa;
3. muestre una **vista previa** del correo;
4. permita **corregir** los datos antes de usarlo;
5. **descargue** un ZIP con el `.html` del correo y una versión `.txt`;
6. se publique en **Vercel**.

### 1.3 Insumos de partida
| Insumo | Uso |
|---|---|
| `Propuesta-mailing-II-2026 default.png` (y kids, salud, senior) | Propuestas gráficas de 600 px de ancho |
| Archivo Figma `Mailings` (`dHzxKlf8dF2GzUV1a8Mgic`) | Fuente de medidas, colores e íconos |
| Página de ejemplo: curso *Herramientas para la inclusión laboral de personas con discapacidad* | Caso de prueba de la extracción |
| `educon.cdc.cool/programa` | Referencia funcional (flujo y formato de la descarga) |

### 1.4 Restricciones definidas desde el inicio
- **HTML para correo:** los clientes de correo no soportan CSS avanzado, así que la maquetación va **con tablas** y estilos **inline**.
- **Una plantilla por categoría:** se empieza por *default* y se agregan *salud*, *kids* y *senior*.
- **Despliegue en Vercel.**

---

## 2. Análisis previo

### 2.1 La herramienta de referencia (`educon.cdc.cool`)
Es una aplicación Next.js. Al revisar su código publicado se confirmó el flujo:
- URL → **"Generar correo"** → formulario editable con **avisos** ("Revisa y corrige antes de enviar") → **"Descargar ZIP (HTML + TXT)"**.
- El ZIP se arma en el navegador con **JSZip** y trae dos archivos: `{nombre}.html` y `{nombre}.txt`.
- El `.txt` es la versión en texto plano del correo: título, descripción, datos, inversión, enlaces y contacto.

Se adoptó el mismo flujo.

### 2.2 La página del programa (fuente de datos)
- **Tecnología:** Drupal 10, con componentes Cohesion (`coh-*`) y Akamai delante.
- **Bloqueo:** sin un User-Agent de navegador, el sitio responde **`Access denied.`**. Por eso la extracción tiene que correr **en el servidor**, que además evita el bloqueo de CORS del navegador.
- **Estructura:** los datos están en componentes con clases estables. El detalle está en la sección 5.2.

---

## 3. Arquitectura

### 3.1 Stack
| Capa | Tecnología | Por qué |
|---|---|---|
| App | **Next.js 16** (App Router) + React 19 + TypeScript | Igual que la referencia; despliegue directo en Vercel |
| Estilos de la app | Tailwind CSS 4 | Solo para la interfaz; el correo no lo usa |
| Extracción | **cheerio** en una Route Handler (`/api/programa`) | Parsear HTML en el servidor sin un navegador |
| Descarga | **JSZip** + **file-saver** (en el cliente) | ZIP con HTML + TXT |
| HTML del correo | Funciones de plantilla en *string* (sin React Email) | Control total del HTML de tablas |
| Imágenes del correo | PNG @2x servidos desde `/public/mail/<tema>/` | Los clientes de correo no muestran SVG |

### 3.2 Estructura del repositorio
```
app/
  page.tsx                 Página: encabezado + <Generador/>
  generador.tsx            UI (cliente): plantilla, URL, avisos, formulario, vista previa, copiar/descargar
  api/programa/route.ts    POST { url } → { ok, data, warnings, fileBaseName }
lib/
  types.ts                 ProgramaData, Contacto, CONTACTO_DEFAULT
  scrape.ts                Descarga y extracción con cheerio
  zip.ts                   descargarZip(html, txt, nombre)
  templates/
    index.ts               Registro del selector (PLANTILLAS)
    temas.ts               Look & feel por categoría (Tema)
    shared.ts              escapeHtml, textoHtml, hrefSeguro, assetBase
    mailing/html.ts        Estructura única del correo (renderMailing)
    mailing/text.ts        Versión .txt (renderMailingText)
public/mail/{default,salud,kids,senior}/   Logos e íconos PNG @2x
docs/PROYECTO.md           Este documento
```

### 3.3 Flujo de datos
```
URL del programa
   │  (navegador) POST /api/programa
   ▼
scrapePrograma(url) ── fetch con User-Agent de Chrome, timeout 10 s
   │
parsePrograma(html) ── cheerio → ProgramaData + warnings
   │
   ▼  (navegador)
Formulario editable ──► renderMailing(data, tema) ──► vista previa (iframe srcDoc)
                                   │
                ┌──────────────────┼───────────────────────┐
                ▼                  ▼                       ▼
   Copiar para pegar      Descargar ZIP (HTML+TXT)   Copiar código HTML
   (texto enriquecido)
```

---

## 4. Diseño: de Figma a la plantilla

### 4.1 Método
Se siguió el método de la skill *figma-a-codigo*: **medir el diseño en vez de interpretarlo**.
1. `get_metadata` sobre cada frame → mapa de nodos con posición y tamaño.
2. Exportar los recursos de sus nodos (`download_assets`, PNG a escala 2).
3. Construir con las medidas del mapa y **verificar midiendo**: posición del logo, alto de las tarjetas, captura lado a lado con la propuesta.

Los textos del mock son de relleno, así que las alturas no se fijan: las tarjetas y los bloques **crecen con su contenido**.

### 4.2 Frames de Figma
| Categoría | Frame | Header (para recortar logo y redes) |
|---|---|---|
| Default | `4123:1217` | logo `4123:1220`, redes `4123:1325…1336` |
| Salud | `4130:1485` | `4130:1494` |
| Kids | `4130:1642` | `4130:1651` |
| Senior | `4130:1819` | `4130:1828` |

### 4.3 Recursos
- Cada tema tiene los mismos 11 archivos: `logo-header`, `ic-facebook`, `ic-instagram`, `ic-youtube`, `ic-linkedin`, `ic-modalidad`, `ic-calendario`, `ic-reloj`, `ic-whatsapp`, `ic-correo` e `ic-reloj-contacto`.
- **Fondos de los íconos:** los íconos exportados traen el **fondo opaco de su tarjeta** (blanco o `#F9F9F8`). Por eso hay dos relojes: el de la tarjeta de datos (blanca) y el de contacto (gris).
- **Recorte desde el header:** en Salud, Kids y Senior el logo y las redes exportados por separado salían con fondo blanco (el logo perdía sus partes blancas). Se **recortaron del export completo del header**, que conserva el fondo real.
- **Senior:** el logo se recortó con 2 px de margen (364×42) para no cortar la "r".
- **Primera versión:** el logo y las redes fueron recortes a 1x del PNG del mockup. Se reemplazaron por los exportes de Figma en cuanto se autorizó el conector.

### 4.4 Estructura del correo (igual en todas las categorías)
1. **Header** (90 px): logo a la izquierda y 4 redes a la derecha.
2. **Banner** del programa (600 px), enlazado a la página del programa.
3. **"Quiero inscribirme →"**, a todo el ancho, hacia el enlace de inscripción.
4. **Tarjeta de 3 columnas:** Modalidad, Inicio de clases y Horarios de clases.
5. **Título y descripción**, más el botón **"Conoce más del programa"**, que lleva al video de YouTube.
6. **Bloque de 2 columnas:** *Inversión COP* | *CUPOS LIMITADOS* con el botón **"Inscríbete ahora"**.
7. **Tarjeta de contacto:** WhatsApp, correo y horario de atención.
8. **Footer:** División de Educación Continuada, dirección, conmutador y "Vigilada Mineducación".

Todo va dentro de un **contenedor blanco** de máximo 600 px, sobre un **fondo exterior también blanco** (antes `#F4F4F4`).

### 4.5 Temas (look & feel)
Las categorías solo cambian colores, logo e íconos (`lib/templates/temas.ts`). Colores medidos sobre cada propuesta:

| Token | Default | Salud | Kids | Senior |
|---|---|---|---|---|
| primario (header, CTA) | `#303E4E` | `#0096C7` | `#9BC01C` | `#A67D03` |
| inversión | `#415A77` | `#1B89AE` | `#8CAE1B` | `#AE891B` |
| celeste (cupos) | `#D4E4F6` | `#D4EDF6` | `#EFF6D4` | `#F6EDD4` |
| borde "Conoce más" | `#8BB7E9` | `#8BD1E9` | `#D6E98B` | `#E9D18B` |
| texto "Conoce más" | `#415A77` | `#1B89AE` | `#8CAE1B` | `#AE891B` |
| título | `#1B263B` | `#1B263B` | `#1F4235` | `#062720` |
| texto cupos / botón blanco | `#0D1B2A` | `#000000` | `#000000` | `#000000` |
| etiquetas de contacto | `#303E4E` | `#1B263B` | `#1F4235` | `#062720` |
| enlace WhatsApp | `#415A77` | `#0096C7` | `#8CAE1B` | `#AE891B` |
| "Conoce más" en negrita | no | sí | sí | sí |
| logo (ancho × alto, margen superior) | 354×44, 23 | 342×45, 23 | 274×56, 17 | 364×42, 23 |

Comunes a todos: descripción `#1F4235`, valores `#62636C`, footer `#0D1B2A`, bordes `#D3D6D8` y fondo de contacto `#F9F9F8`/`#F8F9F9`.

### 4.6 Tipografía (Arial / Helvetica)
| Elemento | Tamaño / interlineado | Peso |
|---|---|---|
| Título | 20 / 26 px | negrita |
| Descripción | 15 / 18 px | normal |
| Etiquetas de tarjetas | 13 / 16 px | negrita |
| Valores de tarjetas | 14 / 17 px | normal |
| "Quiero inscribirme" | 18 px | negrita |
| "Conoce más" / "Inscríbete ahora" | 16 / 15 px | según el tema / negrita |
| "Inversión COP:" / precio | 18 / 26 px | normal / negrita |
| "CUPOS LIMITADOS" | 16 / 20 px | negrita |
| Footer | 13 / 16 px | primera línea en negrita |

---

## 5. Desarrollo

### 5.1 Cronología
| Fase | Qué se hizo |
|---|---|
| **1. Plan** | Análisis de la referencia y de la página de ejemplo; plan aprobado (stack, estructura, extracción, reglas del HTML) |
| **2. App base** | Next.js, Route Handler de extracción, plantilla default, `.txt`, ZIP, UI con vista previa a 600/375 px |
| **3. Primer despliegue** | Proyecto `educon-mailing` en el equipo **toku2** de Vercel; `NEXT_PUBLIC_SITE_URL=https://educon-mailing.vercel.app` |
| **4. Recursos de Figma** | Autorización del MCP de Figma; exportes @2x; ajuste de medidas al mapa de nodos |
| **5. Contacto del asesor** | WhatsApp y correo tomados del **Asistente Profesional** de cada programa |
| **6. Modalidad** | Selector exacto `p.coh-paragraph.title-tag` |
| **7. Plantilla Salud** | Paso a una **estructura única + temas**; Salud como primer tema adicional |
| **8. Plantilla Kids + fondo** | Tema Kids; fondo `#F4F4F4` con contenedor blanco en todas las plantillas |
| **9. Plantilla Senior** | Tema Senior; margen superior del logo como dato fijo de cada tema |
| **10. Video** | "Conoce más del programa" lleva al video de YouTube de la página |
| **11. Robustez al pegar** | Reescritura de la plantilla para que funcione al **pegarla** en Gmail y Outlook web (sección 6) |

### 5.2 Extracción (`lib/scrape.ts`)
**Validación:** solo se aceptan URLs `http(s)://*.unbosque.edu.co/educacion-continua/…`. La descarga usa el User-Agent de Chrome, `Accept-Language: es` y un timeout de 10 s.

| Campo | Fuente en la página | Respaldo |
|---|---|---|
| Título | `h1`, sin el prefijo "Curso:/Diplomado:/…" | `og:title` |
| Descripción | `meta[name=description]` | `og:description` |
| Banner | `picture source[media="(min-width: 1440px)"]` del hero (1333×482, con el texto ya incluido) | `img.coh-image` del hero → `og:image` |
| Modalidad | `p.coh-paragraph.title-tag` (encima del título) | tarjeta "Modalidad" |
| Inicio | tarjeta `li.card-link-icon` que empieza por "Inicio", "Inicia" o "Clases" | — |
| Horario | tarjeta "Horarios de clases" (`<br>` → saltos de línea; se quita la línea "NN horas") | — |
| Inversión COP / USD | tarjetas "Inversión COP" / "Inversión USD" | — |
| Inscripción | `a` cuyo texto contiene "inscrib" y apunta a `artemisa.unbosque.edu.co` (**forzado a https**) | URL del programa |
| Video | `.coh-video video.coh-video-inner[src]` (YouTube, video o *short*, sin `?feature=`) | URL del programa |
| WhatsApp / correo | tarjeta `.card-adviser` del **Asistente Profesional**: teléfono junto a `.card-adviser__link-whatsapp`, `a[href^="mailto:"]` | 3173873592 / asistente4ec@unbosque.edu.co |
| Horario de atención | — | "Lunes a Viernes · 8:00 am. a 5:00 pm." |

**Avisos:** se generan cuando falta un campo, cuando no hay enlace de inscripción, video o asistente, y cuando hay más de un asistente.

**Programas probados:**

| Programa | Resultado |
|---|---|
| Curso de inclusión laboral (el de ejemplo) | Todos los campos; asistente Vivian Galván; video `AK4Ht5lMaAE` |
| Diplomado Arte y Terapia | "Inicia" en vez de "Inicio de clases"; horario de 4 líneas; modalidad *Presencial* |
| Curso de vinos | La fecha viene como "Clases"; video *short*; asistente Óscar Torres |
| Congreso de cuidado intensivo (evento) | Sin inversión ni enlace de inscripción → avisos |

### 5.3 Interfaz (`app/generador.tsx`)
- **Selector de plantilla** (Default, Kids, Salud, Senior) y **campo URL** con "Generar correo" (Enter también envía).
- **Avisos** en un recuadro ámbar.
- **Formulario editable:** título, descripción, modalidad, inicio, horario, inversión, banner, inscripción, URL del programa, video, WhatsApp, correo, horario de atención y nombre del archivo.
- **Vista previa** en un `iframe srcDoc`, con conmutador Escritorio (600) / Móvil (375). Se regenera en el cliente con cada cambio.
- **Acciones:**
  - **Copiar para pegar en el correo:** texto enriquecido. Copia solo el `<body>`, sin el preheader oculto.
  - **Descargar ZIP (HTML + TXT):** el nombre base es el *slug* de la URL.
  - **Copiar código HTML.**
  - **Nuevo.**

### 5.4 Despliegue
- **Proyecto:** Vercel, equipo **toku2**, proyecto `educon-mailing`, dominio **https://educon-mailing.vercel.app**.
- **Variable:** `NEXT_PUBLIC_SITE_URL` (Production y Preview). Las imágenes del correo descargado se cargan desde el dominio público, aunque el HTML se genere en otro lado.
- **Método:** se despliega con la CLI (`vercel deploy --prod --scope toku2`). No hay un repositorio de GitHub conectado.
- La extracción funciona desde los servidores de Vercel; el sitio de la universidad no los bloquea.

---

## 6. Pruebas

### 6.1 Métodos usados
| Prueba | Herramienta | Qué mide |
|---|---|---|
| Extracción | Script `tsx` sobre el HTML guardado + llamadas a `/api/programa` en producción | Campos y avisos por programa |
| Fidelidad visual | Chrome headless a 600 px, comparada lado a lado con el PNG de cada propuesta | Colores, posiciones, recursos |
| Medidas | Píxeles de las capturas (posición del escudo del logo, bordes) | Desvíos contra el mapa de nodos de Figma |
| Responsive | Chrome headless dentro de un iframe de 375 px | Desbordes, ancho de botones |
| Reglas de email | `grep` sobre el HTML: sin `flex/grid/position`, todas las `img` con `alt` y URL absoluta | Compatibilidad básica |
| Pegado real | Claude in Chrome sobre las sesiones de Gmail y Outlook web del usuario | Lo que sobrevive al pegar en el redactor |
| Recibido real | Correos de prueba enviados por el equipo | Lo que ve el destinatario |

### 6.2 Hallazgos y correcciones durante el desarrollo
| Hallazgo | Corrección |
|---|---|
| A 600 px se activaba el diseño móvil (`max-width:600px` también coincide en 600) | Breakpoint en `599px` |
| A 375 px el botón de 550 px desbordaba la tabla (`max-width:100%` no limita el ancho mínimo en tablas automáticas) | Botón fluido en móvil |
| El enlace de inscripción se publica en `http://` | Se fuerza `https://` |
| La modalidad no estaba en las tarjetas | Se toma de `p.title-tag` |
| La fecha de inicio tiene tres nombres según el programa | Se aceptan "Inicio", "Inicia" y "Clases" |
| Al centrar el logo con una fórmula, Senior quedaba 1 px más abajo que en Figma | El margen superior pasa a ser un dato de cada tema |

### 6.3 Prueba de envío real: el correo se pega en el redactor
El método de envío definido es **pegar el correo en el redactor de Gmail web u Outlook web**; no se usa una plataforma de envío masivo. En la primera prueba del equipo pasó esto:

1. **"Quiero inscribirme" no se veía** en ningún cliente.
2. **"Inscríbete ahora"** perdió el fondo, el radio y el tamaño.
3. **Los tamaños de fuente no se respetaban.**
4. **En móvil**, el botón no ocupaba el 100 %.

**Diagnóstico:** al pegar se pierden el `<head>` (media queries y meta), los comentarios condicionales y gran parte del estilo de `<a>`, `<p>` y `<h1>`. El fondo del botón estaba solo en el `<a>`: el redactor lo quitó y quedó **texto blanco sobre blanco**.

**Rediseño de la plantilla** (`lib/templates/mailing/html.ts`):
- **Botones como tabla:** el fondo, el borde y el radio van en el `<td>` (`bgcolor` + `style`). El `<a>` ocupa la celda y repite color y tipografía. "Quiero inscribirme" va al 100 % del ancho; los demás se encogen con `max-width`. Se quitó el VML: con el fondo en la celda, Outlook de escritorio también los muestra, con esquinas rectas.
- **Textos:** sin `<p>` ni `<h1>`. Cada texto va en `<td>` + `<span>`, con fuente, tamaño, interlineado, peso y color explícitos.
- **Responsive sin media queries:**
  - el contenedor es `width:100%; max-width:600px`;
  - las columnas van en % y el logo con `max-width`;
  - el header es una **tabla de dos celdas**, porque Outlook descarta el `inline-block` de los `<div>`;
  - el bloque de inversión queda en dos columnas al 50 %: sin media queries, una columna apilada no puede pasar de su `max-width`.
- **Modo oscuro:** `bgcolor="#FFFFFF"` en el contenedor y en cada celda blanca, `<meta name="color-scheme" content="light only">` y `:root{color-scheme:light only}`.
- **App:** botón *Copiar para pegar en el correo*.

**Resultados medidos** (estilos calculados por el navegador sobre el contenido pegado, plantilla Default):

| Elemento | Esperado | Gmail (redactor) | Gmail (enviado) | Outlook "Combinar formato" | Outlook "Mantener formato de origen" |
|---|---|---|---|---|---|
| "Quiero inscribirme" | `#303E4E`, 550 px, 18 px | ✅ | ✅ | fondo ✅, texto 16 px | ✅ |
| "Inscríbete ahora" | blanco, r = 6 px, 222 px | ✅ | ✅ | fondo ✅, texto subrayado | ✅ |
| Título | 20 px negrita `#1B263B` | ✅ | ✅ | ❌ 16 px negro (Aptos) | ✅ |
| Descripción | 15 px `#1F4235` | ✅ | ✅ | ❌ 16 px negro | ✅ |
| "Inversión COP:" / precio | 18 / 26 px blanco | ✅ | ✅ | ❌ 16 px negro | ✅ |
| Etiquetas / valores | 13 / 14 px | ✅ | ✅ | ❌ 16 px negro | ✅ |
| Header | logo izq. · redes der. | ✅ | ✅ | ✅ (con la tabla) | ✅ |

**Conclusión de la prueba real.** Con su opción por defecto, *Combinar formato*, Outlook web reemplaza la tipografía de todo lo pegado por **Aptos 12 pt en negro**. Solo conserva fondos, bordes, negrita (como `<b>`) y el color de los enlaces. Así llegó el correo de prueba a Mauricio Gutiérrez, con la descripción y la inversión en otro tamaño.

Pegando con **"Mantener formato de origen"** se conserva todo. En Gmail no hace falta ningún paso adicional.

**Instrucción operativa:** en Outlook web, después de pegar, se pulsa el botón **(Ctrl)** → **Mantener formato de origen**. Para no repetirlo, en el mismo menú se puede elegir *Establecer como Pegar predeterminado*.

---

## 7. Estado actual y pendientes

### 7.1 Estado
- **Plantillas:** cuatro activas (Default, Salud, Kids y Senior), con recursos de Figma.
- **Extracción:** completa, incluidos el asistente y el video.
- **Pegado:** la plantilla está preparada para pegarse y probada en los redactores de Gmail y Outlook web.

### 7.2 Pendientes
| Pendiente | Detalle |
|---|---|
| **Despliegue bloqueado** | Desde el 30/09/2026 Vercel bloquea los despliegues: *"el autor del commit no tiene permiso para crear despliegues en este proyecto"*. El único commit del repo es de `centrodediseno@unbosque.edu.co`, que no es miembro del equipo toku2 (plan Hobby). **Producción sigue con la versión anterior a la sección 6.3.** Opciones: hacer un commit con el correo de la cuenta de Vercel o ajustar los miembros o el plan del equipo. |
| Prueba de variantes en "Combinar formato" | Comprobar si algún marcado (`<font>`, tamaños en pt) sobrevive a la opción por defecto de Outlook. Se interrumpió porque las pruebas usan el mismo portapapeles que la persona que trabaja en el equipo. |
| Correo recibido en modo oscuro y en celular | Revisar en la app de Gmail (iOS/Android) y en el modo oscuro de Outlook, que pueden invertir colores aunque el HTML lo intente evitar. |
| Video repetido | El diplomado de Arte y Terapia publica el mismo video que el curso de inclusión laboral (`AK4Ht5lMaAE`); hay que revisarlo con quien publica el contenido. |
| Categoría automática | Hoy la plantilla se elige a mano; se podría preseleccionar según la facultad del programa. |

---

## 8. Mantenimiento

### Agregar una categoría nueva
1. Hacer `get_metadata` del frame en Figma. Anotar el alto del logo y su distancia al borde superior del header.
2. Exportar el header completo a escala 2 y recortar el logo y las 4 redes. Exportar los 6 íconos de datos y contacto, incluido el reloj de contacto.
3. Guardar los 11 PNG en `public/mail/<id>/` con los mismos nombres.
4. Agregar un `Tema` en `lib/templates/temas.ts` con los colores medidos sobre la propuesta.
5. Registrarlo en `PLANTILLAS` (`lib/templates/index.ts`).
6. Verificar con una captura a 600 px lado a lado con la propuesta, a 375 px, y pegándolo en Gmail y Outlook.

### Reglas que no hay que romper en `mailing/html.ts`
- Nada de estilo importante solo en `<a>`, `<p>` o `<h1>`. El fondo, el borde y el radio van en `<td>`.
- Cada texto lleva su fuente, tamaño, interlineado, peso y color inline, en el `<td>` y en el `<span>`.
- Nada que dependa del `<head>`: ni media queries obligatorias ni `<div>` con `inline-block`.
- Todas las imágenes con URL absoluta, `width`/`height`, `alt` y `display:block`.
- Toda la información de la página se escapa (`escapeHtml`) y los enlaces pasan por `hrefSeguro`.

### Comandos
```bash
npm run dev                                    # desarrollo local
npx tsc --noEmit && npm run lint               # tipos y lint
npx vercel deploy --prod --scope toku2 --yes   # producción (ver bloqueo en 7.2)
```
