export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Escapa y convierte saltos de línea en <br>. */
export function textoHtml(s: string): string {
  return escapeHtml(s.trim()).replace(/\r?\n/g, "<br>");
}

/** Escapa un href y fuerza https en artemisa (la página lo publica en http). */
export function hrefSeguro(u: string): string {
  const url = u.trim().replace(/^http:\/\/artemisa\.unbosque\.edu\.co/i, "https://artemisa.unbosque.edu.co");
  return /^(https?:|mailto:|tel:)/i.test(url) ? escapeHtml(url) : "#";
}

/** Origen público donde viven los PNG del correo (dominio de Vercel). */
export function assetBase(): string {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (env) return env.replace(/\/$/, "");
  if (typeof window !== "undefined") return window.location.origin;
  return "";
}
