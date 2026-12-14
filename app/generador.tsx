"use client";

import { useMemo, useState } from "react";
import { PLANTILLAS, plantillaPorId } from "@/lib/templates";
import type { ProgramaData, ScrapeResult } from "@/lib/types";
import { descargarZip } from "@/lib/zip";

type Estado = { tipo: "idle" } | { tipo: "cargando" } | { tipo: "error"; mensaje: string };

export default function Generador() {
  const [plantillaId, setPlantillaId] = useState("default");
  const [url, setUrl] = useState("");
  const [estado, setEstado] = useState<Estado>({ tipo: "idle" });
  const [data, setData] = useState<ProgramaData | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [baseName, setBaseName] = useState("mailing");
  const [ancho, setAncho] = useState<600 | 375>(600);
  const [aviso, setAviso] = useState<string | null>(null);

  const plantilla = plantillaPorId(plantillaId);
  const html = useMemo(() => (data && plantilla?.render ? plantilla.render(data) : ""), [data, plantilla]);

  async function generar() {
    if (!/^https?:\/\//.test(url.trim())) {
      setEstado({ tipo: "error", mensaje: "Ingresa una URL válida (http o https)." });
      return;
    }
    setEstado({ tipo: "cargando" });
    setAviso(null);
    try {
      const res = await fetch("/api/programa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const r: ScrapeResult = await res.json();
      if (!r.ok) {
        setEstado({ tipo: "error", mensaje: r.error });
        return;
      }
      setData(r.data);
      setWarnings(r.warnings);
      setBaseName(r.fileBaseName);
      setEstado({ tipo: "idle" });
    } catch (e) {
      setEstado({ tipo: "error", mensaje: `No se pudo procesar la página: ${e instanceof Error ? e.message : e}` });
    }
  }

  const set = (campo: keyof Omit<ProgramaData, "contacto">) => (v: string) =>
    setData((d) => (d ? { ...d, [campo]: v } : d));
  const setContacto = (campo: keyof ProgramaData["contacto"]) => (v: string) =>
    setData((d) => (d ? { ...d, contacto: { ...d.contacto, [campo]: v } } : d));

  async function descargar() {
    if (!data || !plantilla?.renderText) return;
    try {
      await descargarZip(html, plantilla.renderText(data), baseName);
      setAviso(`${baseName}.zip descargado.`);
    } catch {
      setAviso("No se pudo generar el ZIP.");
    }
  }

  /**
   * Copia el correo como texto enriquecido, listo para pegar con Ctrl/Cmd+V en el redactor de
   * Gmail u Outlook. Va solo el contenido del <body> (el <head> no sobrevive al pegar) y sin el
   * preheader oculto, que algunos redactores muestran al perder el display:none.
   */
  async function copiarParaPegar() {
    if (!data || !plantilla?.renderText) return;
    try {
      const doc = new DOMParser().parseFromString(html, "text/html");
      doc.querySelectorAll("[data-preheader]").forEach((n) => n.remove());
      const cuerpo = doc.body.innerHTML.trim();
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/html": new Blob([cuerpo], { type: "text/html" }),
          "text/plain": new Blob([plantilla.renderText(data)], { type: "text/plain" }),
        }),
      ]);
      setAviso("Correo copiado. Pégalo con Ctrl/Cmd+V en el cuerpo de un correo nuevo.");
    } catch {
      setAviso("No se pudo copiar el correo.");
    }
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(html);
      setAviso("HTML copiado al portapapeles.");
    } catch {
      setAviso("No se pudo copiar el HTML.");
    }
  }

  function reiniciar() {
    setUrl("");
    setData(null);
    setWarnings([]);
    setAviso(null);
    setEstado({ tipo: "idle" });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,660px)]">
      <div className="min-w-0 space-y-6">
        <section className="card space-y-5">
          <fieldset>
            <legend className="label">Plantilla</legend>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PLANTILLAS.map((p) => (
                <label
                  key={p.id}
                  className={`plantilla ${plantillaId === p.id ? "is-active" : ""} ${p.disponible ? "" : "is-disabled"}`}
                >
                  <input
                    type="radio"
                    name="plantilla"
                    value={p.id}
                    checked={plantillaId === p.id}
                    disabled={!p.disponible}
                    onChange={() => setPlantillaId(p.id)}
                    className="sr-only"
                  />
                  <span className="font-semibold">{p.nombre}</span>
                  <span className="text-xs opacity-70">{p.disponible ? p.descripcion : "Próximamente"}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="url" className="label">
              URL del programa
            </label>
            <p className="hint">Enlace de un curso, diplomado o evento de unbosque.edu.co/educacion-continua/…</p>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                id="url"
                type="url"
                inputMode="url"
                className="input flex-1"
                placeholder="https://www.unbosque.edu.co/educacion-continua/curso/…"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), generar())}
                aria-invalid={estado.tipo === "error"}
              />
              <button className="btn btn-primary" onClick={generar} disabled={estado.tipo === "cargando"}>
                {estado.tipo === "cargando" ? "Procesando…" : "Generar correo"}
              </button>
            </div>
            {estado.tipo === "error" && <p className="mt-2 text-sm text-red-700">{estado.mensaje}</p>}
          </div>
        </section>

        {data && (
          <>
            {warnings.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                <p className="font-semibold">Revisa y corrige antes de enviar</p>
                <ul className="mt-1 list-inside list-disc">
                  {warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            <section className="card space-y-4">
              <h2 className="text-sm font-semibold">Editar información</h2>
              <Campo label="Título" value={data.titulo} onChange={set("titulo")} />
              <Campo label="Descripción" value={data.descripcion} onChange={set("descripcion")} multiline />
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo label="Modalidad" value={data.modalidad} onChange={set("modalidad")} placeholder="Virtual" />
                <Campo label="Inicio de clases" value={data.inicio} onChange={set("inicio")} />
                <Campo label="Horarios de clases" value={data.horario} onChange={set("horario")} multiline />
                <Campo label="Inversión COP" value={data.inversionCop} onChange={set("inversionCop")} />
              </div>
              <Campo label="URL del banner" value={data.banner} onChange={set("banner")} />
              <Campo label="Enlace de inscripción" value={data.enlaceInscripcion} onChange={set("enlaceInscripcion")} />
              <Campo label="URL del programa (banner)" value={data.urlPrograma} onChange={set("urlPrograma")} />
              <Campo
                label="Video de YouTube («Conoce más del programa»)"
                value={data.urlVideo}
                onChange={set("urlVideo")}
                placeholder="Si queda vacío, el botón lleva a la página del programa"
              />
              <Campo
                label="Brochure (PDF)"
                value={data.urlBrochure}
                onChange={set("urlBrochure")}
                placeholder="Si queda vacío, no se muestra «Descarga el brochure»"
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo label="Correo" value={data.contacto.correo} onChange={setContacto("correo")} />
                <Campo label="WhatsApp" value={data.contacto.whatsapp} onChange={setContacto("whatsapp")} />
              </div>
              <Campo label="Nombre del archivo" value={baseName} onChange={(v) => setBaseName(v.replace(/[^\w-]+/g, "-"))} />
            </section>
          </>
        )}
      </div>

      <section className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Vista previa</h2>
          <div className="flex gap-1 rounded-lg border border-[var(--border)] p-1 text-sm" role="group" aria-label="Ancho">
            {([600, 375] as const).map((w) => (
              <button
                key={w}
                className={`rounded-md px-3 py-1 ${ancho === w ? "bg-[var(--brand)] text-white" : ""}`}
                onClick={() => setAncho(w)}
                aria-pressed={ancho === w}
              >
                {w === 600 ? "Escritorio" : "Móvil"}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--muted)] p-3">
          {html ? (
            <iframe
              title="Vista previa del correo"
              srcDoc={html}
              className="mx-auto block h-[1200px] bg-white"
              style={{ width: ancho }}
            />
          ) : (
            <p className="py-24 text-center text-sm opacity-60">Pega la URL de un programa para ver el correo.</p>
          )}
        </div>
        {data && (
          <div className="flex flex-wrap items-center gap-2">
            <button className="btn btn-primary" onClick={copiarParaPegar}>
              Copiar para pegar en el correo
            </button>
            <button className="btn" onClick={descargar}>
              Descargar ZIP (HTML + TXT)
            </button>
            <button className="btn" onClick={copiar}>
              Copiar código HTML
            </button>
            <button className="btn btn-ghost" onClick={reiniciar}>
              Nuevo
            </button>
            {aviso && <p className="text-sm opacity-80">{aviso}</p>}
          </div>
        )}
      </section>
    </div>
  );
}

function Campo({
  label,
  value,
  onChange,
  multiline,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {multiline ? (
        <textarea
          className="input mt-1 min-h-20"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input className="input mt-1" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
}
