export type Contacto = {
  whatsapp: string;
  correo: string;
  horarioAtencion: string;
};

/** Datos que alimentan una plantilla de mailing. Todos los textos son planos (sin HTML). */
export type ProgramaData = {
  titulo: string;
  descripcion: string;
  banner: string;
  modalidad: string;
  inicio: string;
  finaliza: string;
  /** Puede traer saltos de línea ("martes y jueves\n6 p.m. a 9 p.m."). */
  horario: string;
  inversionCop: string;
  inversionUsd: string;
  urlPrograma: string;
  /** Video de YouTube del programa; destino de "Conoce más del programa". */
  urlVideo: string;
  /** PDF del brochure; si está vacío no se muestra «Descarga el brochure». */
  urlBrochure: string;
  enlaceInscripcion: string;
  contacto: Contacto;
};

export type ScrapeResult =
  | { ok: true; data: ProgramaData; warnings: string[]; fileBaseName: string }
  | { ok: false; error: string };

/** Respaldo cuando la página no trae la tarjeta del Asistente Profesional. */
export const CONTACTO_DEFAULT: Contacto = {
  whatsapp: "3173873592",
  correo: "asistente4ec@unbosque.edu.co",
  horarioAtencion: "Lunes a Viernes\n8:00 am. a 5:00 pm.",
};
