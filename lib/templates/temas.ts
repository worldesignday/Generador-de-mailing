/**
 * Look & feel de cada categoría. La estructura del correo es la misma (mailing/html.ts);
 * cambian colores, logo del header e íconos (carpeta /public/mail/<id>).
 * Colores medidos sobre las propuestas "Propuesta-mailing-II-2026 <categoría>".
 */
export type Tema = {
  id: string;
  /** `arriba`: distancia del logo al borde superior del header de 90 px (Figma). */
  logo: { ancho: number; alto: number; arriba: number; alt: string };
  /** "Conoce más del programa" va en negrita en algunas categorías. */
  conoceNegrita: boolean;
  colores: {
    primario: string; // header y botón "Quiero inscribirme"
    titulo: string;
    texto: string; // descripción
    gris: string; // valores de tarjetas
    tinta: string; // footer
    cupos: string; // "CUPOS LIMITADOS" y texto del botón blanco
    inversion: string; // bloque "Inversión COP"
    celeste: string; // bloque "Cupos limitados"
    bordeBoton: string; // borde de "Conoce más del programa"
    conoceTexto: string;
    borde: string;
    fondoContacto: string;
    etiquetaContacto: string;
    enlaceContacto: string; // número de WhatsApp
  };
};

// Figma 4123:1217
export const TEMA_DEFAULT: Tema = {
  id: "default",
  logo: { ancho: 354, alto: 44, arriba: 23, alt: "Universidad El Bosque · Educación Continuada" },
  conoceNegrita: false,
  colores: {
    primario: "#303E4E",
    titulo: "#1B263B",
    texto: "#1F4235",
    gris: "#62636C",
    tinta: "#0D1B2A",
    cupos: "#0D1B2A",
    inversion: "#415A77",
    celeste: "#D4E4F6",
    bordeBoton: "#8BB7E9",
    conoceTexto: "#415A77",
    borde: "#D3D6D8",
    fondoContacto: "#F9F9F8",
    etiquetaContacto: "#303E4E",
    enlaceContacto: "#415A77",
  },
};

// Figma 4130:1485
export const TEMA_SALUD: Tema = {
  id: "salud",
  logo: { ancho: 342, alto: 45, arriba: 23, alt: "Universidad El Bosque · Educación Continuada en Salud" },
  conoceNegrita: true,
  colores: {
    primario: "#0096C7",
    titulo: "#1B263B",
    texto: "#1F4235",
    gris: "#62636C",
    tinta: "#0D1B2A",
    cupos: "#000000",
    inversion: "#1B89AE",
    celeste: "#D4EDF6",
    bordeBoton: "#8BD1E9",
    conoceTexto: "#1B89AE",
    borde: "#D3D6D8",
    fondoContacto: "#F8F9F9",
    etiquetaContacto: "#1B263B",
    enlaceContacto: "#0096C7",
  },
};

// Figma 4130:1642
export const TEMA_KIDS: Tema = {
  id: "kids",
  logo: { ancho: 274, alto: 56, arriba: 17, alt: "Universidad El Bosque · El Bosque Kids Junior" },
  conoceNegrita: true,
  colores: {
    primario: "#9BC01C",
    titulo: "#1F4235",
    texto: "#1F4235",
    gris: "#62636C",
    tinta: "#0D1B2A",
    cupos: "#000000",
    inversion: "#8CAE1B",
    celeste: "#EFF6D4",
    bordeBoton: "#D6E98B",
    conoceTexto: "#8CAE1B",
    borde: "#D3D6D8",
    fondoContacto: "#F9F9F8",
    etiquetaContacto: "#1F4235",
    enlaceContacto: "#8CAE1B",
  },
};

// Figma 4130:1819
export const TEMA_SENIOR: Tema = {
  id: "senior",
  logo: { ancho: 364, alto: 42, arriba: 23, alt: "Universidad El Bosque · El Bosque Senior" },
  conoceNegrita: true,
  colores: {
    primario: "#A67D03",
    titulo: "#062720",
    texto: "#1F4235",
    gris: "#62636C",
    tinta: "#0D1B2A",
    cupos: "#000000",
    inversion: "#AE891B",
    celeste: "#F6EDD4",
    bordeBoton: "#E9D18B",
    conoceTexto: "#AE891B",
    borde: "#D3D6D8",
    fondoContacto: "#F9F9F8",
    etiquetaContacto: "#062720",
    enlaceContacto: "#AE891B",
  },
};
