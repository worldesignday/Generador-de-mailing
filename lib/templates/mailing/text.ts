import type { ProgramaData } from "../../types";

const unaLinea = (s: string) => s.trim().split(/\r?\n/).map((l) => l.trim()).filter(Boolean).join(" · ");

export function renderMailingText(d: ProgramaData): string {
  const l: string[] = [];
  const push = (etiqueta: string, valor: string) => valor.trim() && l.push(`${etiqueta}: ${unaLinea(valor)}`);

  l.push(d.titulo.trim(), "");
  if (d.descripcion.trim()) l.push(d.descripcion.trim(), "");

  push("Modalidad", d.modalidad);
  push("Inicio de clases", d.inicio);
  push("Horarios de clases", d.horario);
  if (d.inversionCop.trim()) l.push(`Inversión COP: $${d.inversionCop.trim().replace(/^\$\s*/, "")}`);
  push("Inversión USD", d.inversionUsd);
  l.push("CUPOS LIMITADOS", "");

  l.push(`Quiero inscribirme: ${d.enlaceInscripcion || d.urlPrograma}`);
  l.push(`Conoce más del programa: ${d.urlVideo || d.urlPrograma}`);
  if (d.urlVideo) l.push(`Página del programa: ${d.urlPrograma}`);
  l.push("");

  const { whatsapp, correo, horarioAtencion } = d.contacto;
  if (whatsapp || correo || horarioAtencion) {
    l.push("Contacto");
    push("WhatsApp", whatsapp);
    push("Correo electrónico", correo);
    push("Horario de atención", horarioAtencion);
    l.push("");
  }

  l.push(
    "División de Educación Continuada",
    "Carrera 7b Bis # 132 - 28 HUB iEX - Segundo piso.",
    "Conmutador: 6489000 Ext.: 3934 - 3935 - 1210",
    "Universidad El Bosque · Vigilada Mineducación"
  );
  return l.join("\n") + "\n";
}
