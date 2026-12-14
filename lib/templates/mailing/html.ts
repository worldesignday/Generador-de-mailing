import type { ProgramaData } from "../../types";
import type { Tema } from "../temas";
import { assetBase, escapeHtml, hrefSeguro, textoHtml } from "../shared";

// Estructura y medidas de Figma (archivo dHzxKlf8dF2GzUV1a8Mgic; frames 4123:1217 default, 4130:1485 salud,
// 4130:1642 kids, 4130:1819 senior; 600 px). Las categorías solo cambian colores, logo e íconos (../temas.ts).
// Los PNG de /public/mail/<tema> son exportes @2x; los íconos traen el fondo opaco de su tarjeta
// (blanco o gris claro), por eso el reloj de contacto es un archivo aparte.
//
// El correo se envía PEGÁNDOLO en el redactor de Gmail / Outlook web. Al pegar se pierden el <head>
// (media queries, meta), los comentarios condicionales y buena parte del estilo de <a>, <p> y <h1>. Reglas:
//  - todo el estilo va inline, y el que importa (fondo, borde, radio) va en <td>, no en <a>;
//  - los textos van en <td> + <span> con fuente, tamaño, interlineado, peso y color explícitos;
//  - lo responsive no depende de media queries: contenedor fluido (max-width), columnas en % que se
//    encogen, botones y logo con max-width. No se usan <div> inline-block: Outlook web los descarta.
//    El <style> del <head> solo refina en los clientes que lo leen.
const FONT = "Arial, Helvetica, sans-serif";
// Fondo exterior y contenedor blancos (común a todas las categorías). El blanco se repite en cada
// celda blanca para que el modo oscuro no lo invierta.
const BLANCO = "#FFFFFF";
const FONDO = BLANCO;

const SOCIAL = [
  ["facebook", "https://www.facebook.com/UElBosque.EduCon/", "Facebook"],
  ["instagram", "https://www.instagram.com/uelbosque.educon/", "Instagram"],
  ["youtube", "https://www.youtube.com/@UElBosque.EduCon", "YouTube"],
  ["linkedin", "https://www.linkedin.com/company/educacioncontinuadauniversidadelbosque/", "LinkedIn"],
] as const;

// Los PNG de /public/mail/<tema> están subidos a la biblioteca de medios de unbosque.edu.co
// (/media/add/image, 2026-12-09). Drupal guarda todo en una sola carpeta y numera los nombres
// repetidos, así que cada tema quedó con un sufijo distinto (el logo con otro orden que los íconos).
// Si se vuelve a subir una imagen, actualizar estos sufijos o la URL.
const MEDIOS = "https://www.unbosque.edu.co/sites/default/files/2026-12";
const SUFIJO_ICONO: Record<string, string> = { default: "", salud: "_0", kids: "_1", senior: "_2" };
const SUFIJO_LOGO: Record<string, string> = { default: "", salud: "_1", kids: "_2", senior: "_0" };

function urlImagen(tema: string, nombre: string): string {
  const sufijos = nombre === "logo-header" ? SUFIJO_LOGO : SUFIJO_ICONO;
  if (!(tema in sufijos)) return `${assetBase()}/mail/${tema}/${nombre}.png`;
  return `${MEDIOS}/${nombre}${sufijos[tema]}.png`;
}

type Tipo = { tamano: number; alto: number; color: string; negrita?: boolean };

const fuente = (t: Tipo) =>
  `font-family:${FONT};font-size:${t.tamano}px;line-height:${t.alto}px;color:${t.color};font-weight:${t.negrita ? "bold" : "normal"};`;

/** Texto con su estilo completo repetido en un <span> (el <td> que lo contiene también lo lleva). */
const span = (t: Tipo, html: string) => `<span style="${fuente(t)}">${html}</span>`;

type Boton = {
  href: string;
  texto: string;
  /** Ancho en px, o "100%" para que ocupe todo el ancho disponible. */
  ancho: number | "100%";
  alto: number;
  fondo: string;
  color: string;
  borde?: string;
  tamano: number;
  negrita?: boolean;
  radio: number;
  /** El texto no se parte en dos líneas (el botón ya es más ancho que el texto). */
  nowrap?: boolean;
};

/**
 * Botón como tabla: fondo, borde y radio en el <td> (lo que los redactores conservan al pegar);
 * el <a> ocupa la celda entera y repite color y tipografía.
 */
function boton(b: Boton): string {
  const href = hrefSeguro(b.href);
  const borde = b.borde ? `border:2px solid ${b.borde};` : "";
  // El borde (2 px por lado) suma al alto; se descuenta del interlineado.
  const lineaAlto = b.borde ? b.alto - 4 : b.alto;
  const t: Tipo = { tamano: b.tamano, alto: lineaAlto, color: b.color, negrita: b.negrita };
  const nowrap = b.nowrap ? "white-space:nowrap;" : "";
  const anchoAttr = b.ancho === "100%" ? "100%" : String(b.ancho);
  // Los botones de ancho fijo se encogen si la columna es más angosta (móvil), sin media queries.
  const anchoCss = b.ancho === "100%" ? "width:100%;" : `width:100%;max-width:${b.ancho}px;`;
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" width="${anchoAttr}" style="${anchoCss}border-collapse:separate;margin:0 auto;">
  <tr>
    <td align="center" valign="middle" height="${lineaAlto}" bgcolor="${b.fondo}" style="background-color:${b.fondo};${borde}border-radius:${b.radio}px;${fuente(t)}${nowrap}text-align:center;">
      <a href="${href}" target="_blank" style="display:block;background-color:${b.fondo};border-radius:${b.radio}px;${fuente(t)}${nowrap}text-align:center;text-decoration:none;"><span style="${fuente(t)}${nowrap}">${b.texto}</span></a>
    </td>
  </tr>
</table>`;
}

/** Celda de tarjeta: ícono + etiqueta + valor. `sep` dibuja el divisor izquierdo. */
function celdaDato(
  C: Tema["colores"],
  fondo: string,
  icono: string,
  etiqueta: string,
  valorHtml: string,
  sep: boolean,
  etiquetaColor: string,
  ancho = "33%"
): string {
  const borde = sep ? `border-left:1px solid ${C.borde};` : "";
  const et: Tipo = { tamano: 13, alto: 16, color: etiquetaColor, negrita: true };
  const va: Tipo = { tamano: 14, alto: 17, color: C.gris };
  return `<td width="${ancho}" valign="top" align="center" bgcolor="${fondo}" style="${borde}background-color:${fondo};padding:13px 8px 13px 8px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr><td align="center" style="padding:0 0 5px 0;"><img src="${icono}" width="24" height="24" alt="" style="display:block;border:0;margin:0 auto;width:24px;height:24px;"></td></tr>
    <tr><td align="center" style="${fuente(et)}padding:0 0 3px 0;">${span(et, etiqueta)}</td></tr>
    <tr><td align="center" style="${fuente(va)}">${span(va, valorHtml || "&nbsp;")}</td></tr>
  </table>
</td>`;
}

export function renderMailing(d: ProgramaData, tema: Tema): string {
  const C = tema.colores;
  // Header de 90 px: el logo va a `logo.arriba` px del borde superior, como en Figma.
  const padLogo = tema.logo.arriba;
  const padLogoAbajo = 90 - tema.logo.alto - padLogo;
  const img = (n: string) => urlImagen(tema.id, n);
  const titulo = escapeHtml(d.titulo.trim());
  const preheader = escapeHtml(d.descripcion.trim());
  const inscripcion = d.enlaceInscripcion || d.urlPrograma;

  const inversion = d.inversionCop.trim();
  const precio = inversion ? `$${escapeHtml(inversion.replace(/^\$\s*/, ""))}` : "";

  const wa = d.contacto.whatsapp.replace(/\D/g, "");
  const waHref = wa ? `https://wa.me/${wa.length === 10 ? "57" + wa : wa}` : "";
  // Celular colombiano de 10 dígitos como en el diseño: 317 399 0843.
  const waTexto = wa.length === 10 ? `${wa.slice(0, 3)} ${wa.slice(3, 6)} ${wa.slice(6)}` : d.contacto.whatsapp.trim();
  const correo = d.contacto.correo.trim();
  // Columna de ~270 px: el correo cabe entero; <wbr> deja partirlo en la arroba si la pantalla es angosta.
  const correoHtml = correo.includes("@")
    ? `${escapeHtml(correo.split("@")[0])}<wbr>@${escapeHtml(correo.split("@").slice(1).join("@"))}`
    : escapeHtml(correo);
  // Enlaces de contacto en negrita y subrayados, como en el diseño.
  const link = (href: string, html: string, t: Tipo) =>
    href
      ? `<a href="${hrefSeguro(href)}" target="_blank" style="${fuente(t)}text-decoration:underline;"><span style="${fuente(t)}text-decoration:underline;">${html}</span></a>`
      : span(t, html);

  const tTitulo: Tipo = { tamano: 26, alto: 32, color: C.titulo, negrita: true };
  const tDesc: Tipo = { tamano: 15, alto: 18, color: C.texto };
  const tInvLabel: Tipo = { tamano: 18, alto: 22, color: BLANCO };
  const tInvPrecio: Tipo = { tamano: 26, alto: 32, color: BLANCO, negrita: true };
  const tCupos: Tipo = { tamano: 16, alto: 20, color: C.cupos, negrita: true };
  const tFooter: Tipo = { tamano: 13, alto: 16, color: C.tinta };
  const tWa: Tipo = { tamano: 14, alto: 17, color: C.enlaceContacto, negrita: true };
  const tCorreo: Tipo = { tamano: 14, alto: 17, color: C.enlaceContacto, negrita: true };

  // «Conoce más» relleno y «Descarga el brochure» con borde, lado a lado (mailing de referencia
  // actualizacion-derecho-civil-familia). Sin brochure queda solo «Conoce más».
  const brochure = d.urlBrochure.trim();
  const btnConoce = boton({ href: d.urlVideo || d.urlPrograma, texto: "Conoce más del programa", ancho: 240, alto: 46, fondo: C.inversion, color: BLANCO, borde: C.inversion, tamano: 16, negrita: tema.conoceNegrita, radio: 8 });
  const btnBrochure = boton({ href: brochure, texto: "Descarga el brochure", ancho: 240, alto: 46, fondo: BLANCO, color: C.conoceTexto, borde: C.bordeBoton, tamano: 16, negrita: tema.conoceNegrita, radio: 8 });

  // Bloque inversión/cupos: dos columnas al 50 % con alto fijo. No se apilan en móvil: sin media
  // queries una columna apilada no puede pasar de su max-width; al 50 % caben ambas (≈160 px a 375).
  const columnaInv = (fondo: string, contenido: string, radio: string) =>
    `<td width="50%" align="center" valign="middle" height="110" bgcolor="${fondo}" style="background-color:${fondo};height:110px;border-radius:${radio};padding:0 10px;">${contenido}</td>`;

  return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" lang="es">
<head>
<meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no, date=no, address=no, email=no">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>${titulo}</title>
<!--[if mso]>
<noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
<style>table,td,span,a{font-family:Arial,Helvetica,sans-serif !important;}</style>
<![endif]-->
<style type="text/css">
  :root{color-scheme:light only;supported-color-schemes:light only;}
  body{margin:0 !important;padding:0 !important;width:100% !important;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;}
  table{border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt;}
  img{border:0;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic;}
  a[x-apple-data-detectors]{color:inherit !important;text-decoration:none !important;}
  @media only screen and (max-width:599px){
    .px{padding-left:16px !important;padding-right:16px !important;}
    .stack{display:block !important;width:100% !important;box-sizing:border-box;padding-left:0 !important;padding-right:0 !important;}
    .btn-gap{padding-top:12px !important;}
  }
</style>
</head>
<body style="margin:0;padding:0;background-color:${FONDO};">
<div data-preheader style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">${preheader}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${FONDO}" style="width:100%;background-color:${FONDO};">
<tr><td align="center" valign="top" bgcolor="${FONDO}" style="background-color:${FONDO};">

<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" align="center" bgcolor="${BLANCO}" style="width:100%;max-width:600px;margin:0 auto;background-color:${BLANCO};">

  <!-- Header: tabla de dos celdas (Outlook web descarta inline-block/max-width en <div> al pegar).
       El logo se encoge con max-width:100 % si la pantalla es angosta; las redes conservan su tamaño. -->
  <tr>
    <td class="px" bgcolor="${C.primario}" style="background-color:${C.primario};padding:${padLogo}px 18px ${padLogoAbajo}px 33px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td valign="middle" align="left" style="padding:0 12px 0 0;">
            <img src="${img("logo-header")}" width="${tema.logo.ancho}" height="${tema.logo.alto}" alt="${tema.logo.alt}" style="display:block;border:0;width:100%;max-width:${tema.logo.ancho}px;height:auto;color:${BLANCO};font-family:${FONT};font-size:16px;">
          </td>
          <td valign="middle" align="right" width="132" style="width:132px;white-space:nowrap;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="right"><tr>
              ${SOCIAL.map(
                ([id, href, alt], i) =>
                  `<td style="padding-left:${i ? 12 : 0}px;"><a href="${href}" target="_blank" style="text-decoration:none;"><img src="${img("ic-" + id)}" width="24" height="24" alt="${alt}" style="display:block;border:0;width:24px;height:24px;"></a></td>`
              ).join("")}
            </tr></table>
          </td>
        </tr>
      </table>
    </td>
  </tr>

  <!-- Banner -->
  <tr>
    <td align="center" bgcolor="${BLANCO}" style="background-color:${BLANCO};padding:0;">
      ${
        d.urlPrograma
          ? `<a href="${hrefSeguro(d.urlPrograma)}" target="_blank" style="text-decoration:none;">`
          : ""
      }<img src="${escapeHtml(d.banner)}" width="600" alt="${titulo}" style="display:block;border:0;width:100%;max-width:600px;height:auto;font-family:${FONT};font-size:16px;color:${C.titulo};">${d.urlPrograma ? "</a>" : ""}
    </td>
  </tr>

  <!-- CTA principal: ancho 100 % del espacio disponible, sin media queries -->
  <tr>
    <td class="px" align="center" bgcolor="${BLANCO}" style="background-color:${BLANCO};padding:26px 25px 0 25px;">
      ${boton({ href: inscripcion, texto: "Quiero inscribirme &rarr;", ancho: "100%", alto: 43, fondo: C.primario, color: BLANCO, tamano: 18, negrita: true, radio: 6 })}
    </td>
  </tr>

  <!-- Datos del programa -->
  <tr>
    <td class="px" bgcolor="${BLANCO}" style="background-color:${BLANCO};padding:24px 25px 0 25px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${BLANCO}" style="background-color:${BLANCO};border:1px solid ${C.borde};border-radius:10px;border-collapse:separate;">
        <tr>
          ${celdaDato(C, BLANCO, img("ic-modalidad"), "Modalidad", textoHtml(d.modalidad), false, C.titulo)}
          ${celdaDato(C, BLANCO, img("ic-calendario"), "Inicio de clases", textoHtml(d.inicio), true, C.titulo)}
          ${celdaDato(C, BLANCO, img("ic-reloj"), "Horarios de clases", textoHtml(d.horario), true, C.titulo)}
        </tr>
      </table>
    </td>
  </tr>

  <!-- Título y descripción -->
  <tr>
    <td class="px" align="center" bgcolor="${BLANCO}" style="background-color:${BLANCO};padding:36px 45px 0 45px;${fuente(tTitulo)}text-align:center;">
      ${span(tTitulo, titulo)}
    </td>
  </tr>
  ${
    d.descripcion.trim()
      ? `<tr>
    <td class="px" align="center" bgcolor="${BLANCO}" style="background-color:${BLANCO};padding:8px 45px 0 45px;${fuente(tDesc)}text-align:center;">
      ${span(tDesc, textoHtml(d.descripcion))}
    </td>
  </tr>`
      : ""
  }
  <tr>
    <td class="px" align="center" bgcolor="${BLANCO}" style="background-color:${BLANCO};padding:12px 25px 0 25px;">
      ${
        brochure
          ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td class="stack" width="50%" align="center" valign="top" style="padding:0 6px 0 0;">${btnConoce}</td>
          <td class="stack btn-gap" width="50%" align="center" valign="top" style="padding:0 0 0 6px;">${btnBrochure}</td>
        </tr>
      </table>`
          : btnConoce
      }
    </td>
  </tr>

  <!-- Inversión y cupos -->
  <tr>
    <td class="px" align="center" bgcolor="${BLANCO}" style="background-color:${BLANCO};padding:24px 25px 0 25px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;">
        <tr>
          ${columnaInv(
            C.inversion,
            `${span(tInvLabel, "Inversión COP:")}${precio ? `<br>${span(tInvPrecio, precio)}` : ""}`,
            "10px 0 0 10px"
          )}
          ${columnaInv(
            C.celeste,
            `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr><td align="center" style="${fuente(tCupos)}padding:0 0 10px 0;">${span(tCupos, "CUPOS LIMITADOS")}</td></tr>
              <tr><td align="center">${boton({ href: inscripcion, texto: "Inscríbete ahora", ancho: 222, alto: 42, fondo: BLANCO, color: C.cupos, tamano: 15, negrita: true, radio: 6 })}</td></tr>
            </table>`,
            "0 10px 10px 0"
          )}
        </tr>
      </table>
    </td>
  </tr>

  <!-- Contacto -->
  <tr>
    <td class="px" bgcolor="${BLANCO}" style="background-color:${BLANCO};padding:24px 25px 0 25px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.fondoContacto}" style="background-color:${C.fondoContacto};border:1px solid ${C.borde};border-radius:10px;border-collapse:separate;">
        <tr>
          ${celdaDato(C, C.fondoContacto, img("ic-correo"), "Correo Electrónico", link(correo ? `mailto:${correo}` : "", correoHtml, tCorreo), false, C.etiquetaContacto, "50%")}
          ${celdaDato(C, C.fondoContacto, img(tema.id === "default" ? "ic-whatsapp-verde" : "ic-whatsapp"), "WhatsApp", link(waHref, escapeHtml(waTexto), tWa), true, C.etiquetaContacto, "50%")}
        </tr>
      </table>
    </td>
  </tr>

  <!-- Footer -->
  <tr>
    <td class="px" align="center" bgcolor="${BLANCO}" style="background-color:${BLANCO};padding:43px 25px 40px 25px;${fuente(tFooter)}text-align:center;">
      ${span({ ...tFooter, negrita: true }, "División de Educación Continuada:")}<br>
      ${span(tFooter, "Carrera 7b Bis # 132 - 28 HUB iEX - Segundo piso.<br>Conmutador: 6489000 Ext.: 3934 - 3935 - 1210<br>Vigilada Mineducación")}
    </td>
  </tr>

</table>
<!--[if mso]></td></tr></table><![endif]-->

</td></tr>
</table>
</body>
</html>`;
}
