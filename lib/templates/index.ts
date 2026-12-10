import type { ProgramaData } from "../types";
import { renderMailing } from "./mailing/html";
import { renderMailingText } from "./mailing/text";
import { TEMA_DEFAULT, TEMA_KIDS, TEMA_SALUD, TEMA_SENIOR } from "./temas";

export type Plantilla = {
  id: string;
  nombre: string;
  descripcion: string;
  disponible: boolean;
  render?: (d: ProgramaData) => string;
  renderText?: (d: ProgramaData) => string;
};

// Cada plantilla es la misma estructura con otro tema (lib/templates/temas.ts).
export const PLANTILLAS: Plantilla[] = [
  {
    id: "default",
    nombre: "Default",
    descripcion: "Cursos y diplomados generales",
    disponible: true,
    render: (d) => renderMailing(d, TEMA_DEFAULT),
    renderText: renderMailingText,
  },
  {
    id: "kids",
    nombre: "Kids",
    descripcion: "Programas para niños",
    disponible: true,
    render: (d) => renderMailing(d, TEMA_KIDS),
    renderText: renderMailingText,
  },
  {
    id: "salud",
    nombre: "Salud",
    descripcion: "Programas del área de salud",
    disponible: true,
    render: (d) => renderMailing(d, TEMA_SALUD),
    renderText: renderMailingText,
  },
  {
    id: "senior",
    nombre: "Senior",
    descripcion: "Programas para adultos mayores",
    disponible: true,
    render: (d) => renderMailing(d, TEMA_SENIOR),
    renderText: renderMailingText,
  },
];

export const plantillaPorId = (id: string) => PLANTILLAS.find((p) => p.id === id);
