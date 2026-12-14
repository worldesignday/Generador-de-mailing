import * as cheerio from "cheerio";
import { CONTACTO_DEFAULT, type ProgramaData, type ScrapeResult } from "./types";

// unbosque.edu.co (Drupal + Akamai) responde "Access denied." sin un User-Agent de navegador.
const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0 Safari/537.36";

export function validarUrl(raw: string): URL | null {
  try {
    const url = new URL(raw.trim());
    if (!/^https?:$/.test(url.protocol)) return null;
    if (!/(^|\.)unbosque\.edu\.co$/.test(url.hostname)) return null;
    if (!url.pathname.startsWith("/educacion-continua/")) return null;
    return url;
  } catch {
    return null;
  }
}

export async function scrapePrograma(raw: string): Promise<ScrapeResult> {
  const url = validarUrl(raw);
  if (!url) {
    return {
      ok: false,
      error: "La URL debe ser de un programa de unbosque.edu.co/educacion-continua/…",
    };
  }

  let html: string;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, "Accept-Language": "es" },
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (!res.ok) return { ok: false, error: `La página respondió ${res.status}.` };
    html = await res.text();
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, error: `No se pudo descargar la página: ${msg}` };
  }

  return parsePrograma(html, url.toString());
}

const limpiar = (s: string | undefined) => (s ?? "").replace(/\s+/g, " ").trim();

export function parsePrograma(html: string, urlPrograma: string): ScrapeResult {
  if (html.trim() === "Access denied.") {
    return { ok: false, error: "El sitio bloqueó la consulta (Access denied)." };
  }
  const $ = cheerio.load(html);
  const abs = (href: string | undefined) => {
    if (!href) return "";
    try {
      return new URL(href, urlPrograma).toString();
    } catch {
      return "";
    }
  };
  const meta = (sel: string) => limpiar($(sel).attr("content"));

  // Título: el h1 viene como "Curso: Cómo Implementar…"; el tipo ya lo dice el banner.
  const h1 = limpiar($("h1").first().text()).replace(/^(curso|diplomado|seminario|taller|evento|programa)\s*:\s*/i, "");
  const titulo = h1 || meta('meta[property="og:title"]');

  const descripcion = meta('meta[name="description"]') || meta('meta[property="og:description"]');

  // Banner: la fuente de escritorio más ancha del hero (trae el texto del programa integrado).
  const heroSrc =
    $('picture source[media="(min-width: 1440px)"]').first().attr("srcset") ||
    $("img.coh-image[class*='hero_banner']").first().attr("src") ||
    $('meta[property="og:image"]').attr("content");
  const banner = abs(heroSrc?.split(/\s+/)[0]);

  // Tarjetas etiqueta/valor: <li class="card-link-icon"> … <p>Etiqueta</p><p>Valor</p>
  const tarjetas = new Map<string, string>();
  $("li.card-link-icon").each((_, li) => {
    const ps = $(li).find("p");
    if (ps.length < 2) return;
    const etiqueta = limpiar(ps.eq(0).text()).toLowerCase();
    const valorHtml = ps.eq(1).html() ?? "";
    const valor = cheerio
      .load(valorHtml.replace(/<br\s*\/?>/gi, "\n"))
      .text()
      .split("\n")
      .map(limpiar)
      .filter(Boolean)
      .join("\n");
    if (etiqueta && valor && !tarjetas.has(etiqueta)) tarjetas.set(etiqueta, valor);
  });
  const tarjeta = (...claves: string[]) => {
    for (const [k, v] of tarjetas) if (claves.some((c) => k.startsWith(c))) return v;
    return "";
  };

  // Horario: la página a veces añade la intensidad ("48 horas") como última línea.
  const horarioLineas = tarjeta("horario").split("\n");
  const intensidad = horarioLineas.filter((l) => /^\d+\s*horas?$/i.test(l));
  const horario = horarioLineas.filter((l) => !intensidad.includes(l)).join("\n");

  let enlaceInscripcion = "";
  $("a[href]").each((_, a) => {
    if (enlaceInscripcion) return;
    const texto = limpiar($(a).text()).toLowerCase();
    const href = $(a).attr("href") ?? "";
    // La página lo publica en http; artemisa también responde en https.
    if (/inscrib/.test(texto) && /artemisa\.unbosque\.edu\.co/.test(href))
      enlaceInscripcion = abs(href).replace(/^http:/, "https:");
  });

  // Video: <div class="coh-video"><video class="coh-video-inner" src="https://www.youtube.com/watch?v=…">
  // (también llegan shorts: youtube.com/shorts/…?feature=share).
  let urlVideo = "";
  $(".coh-video video[src], video.coh-video-inner[src]").each((_, v) => {
    if (urlVideo) return;
    const src = abs($(v).attr("src"));
    if (/^https?:\/\/((www|m)\.)?(youtube\.com|youtu\.be)\//i.test(src)) {
      const u = new URL(src);
      u.searchParams.delete("feature");
      urlVideo = u.toString();
    }
  });

  // Brochure: enlace rápido <a class="coh-link quick-link" href="…-brochure.pdf"> Brochure </a>.
  let urlBrochure = "";
  $("a[href]").each((_, a) => {
    if (urlBrochure) return;
    const href = $(a).attr("href") ?? "";
    if (/brochure/i.test(limpiar($(a).text())) && /\.pdf(\?|#|$)/i.test(href)) urlBrochure = abs(href);
  });

  // Contacto: tarjeta del asistente asignado al programa
  // (<div class="card-adviser"> <p>Asistente Profesional</p> <h3>Nombre</h3> <p>317… <a class="card-adviser__link-whatsapp"></a></p> <a href="mailto:…">).
  const asesores = $(".card-adviser").filter((_, el) => /asistente/i.test($(el).text()));
  const asesor = asesores.first();
  const whatsapp = limpiar(asesor.find(".card-adviser__link-whatsapp").parent().text()).replace(/[^\d+ ]/g, "").trim();
  const correo = limpiar(asesor.find('a[href^="mailto:"]').first().attr("href")?.replace(/^mailto:/i, ""));

  const data: ProgramaData = {
    titulo,
    descripcion,
    banner,
    // Modalidad: etiqueta encima del título (<p class="coh-paragraph title-tag">Virtual</p>).
    modalidad: limpiar($("p.coh-paragraph.title-tag").first().text()) || tarjeta("modalidad"),
    // Según el programa la tarjeta se llama "Inicio de clases", "Inicia" o "Clases".
    inicio: tarjeta("inicio", "inicia", "clases"),
    finaliza: tarjeta("finaliza"),
    horario,
    inversionCop: tarjeta("inversión cop", "inversion cop").replace(/^\$\s*/, ""),
    inversionUsd: tarjeta("inversión usd", "inversion usd"),
    urlPrograma,
    urlVideo,
    urlBrochure,
    enlaceInscripcion: enlaceInscripcion || urlPrograma,
    contacto: {
      whatsapp: whatsapp || CONTACTO_DEFAULT.whatsapp,
      correo: correo || CONTACTO_DEFAULT.correo,
      horarioAtencion: CONTACTO_DEFAULT.horarioAtencion,
    },
  };

  const warnings: string[] = [];
  const faltan: [keyof ProgramaData, string][] = [
    ["titulo", "Título"],
    ["descripcion", "Descripción"],
    ["banner", "Banner"],
    ["modalidad", "Modalidad"],
    ["inicio", "Inicio de clases"],
    ["horario", "Horarios de clases"],
    ["inversionCop", "Inversión COP"],
  ];
  for (const [k, nombre] of faltan) {
    if (!data[k]) warnings.push(`No se encontró «${nombre}» en la página; complétalo a mano.`);
  }
  if (!enlaceInscripcion) {
    warnings.push("No se encontró el enlace de inscripción; los botones apuntan a la página del programa.");
  }

  if (!urlVideo) {
    warnings.push("No se encontró el video de YouTube; «Conoce más del programa» apunta a la página del programa.");
  }
  if (!urlBrochure) {
    warnings.push("No se encontró el brochure; el correo no lleva el botón «Descarga el brochure».");
  }
  if (!whatsapp || !correo) {
    warnings.push("No se encontró el Asistente Profesional del programa; el contacto usa los datos por defecto de Educación Continuada.");
  }
  if (asesores.length > 1) {
    warnings.push(`La página tiene ${asesores.length} asistentes; se usó el primero. Revisa el contacto.`);
  }

  return { ok: true, data, warnings, fileBaseName: slugDeUrl(urlPrograma) };
}

export function slugDeUrl(u: string): string {
  try {
    const partes = new URL(u).pathname.split("/").filter(Boolean);
    return (partes.at(-1) || "mailing").slice(0, 80);
  } catch {
    return "mailing";
  }
}
