import { scrapePrograma } from "@/lib/scrape";

export async function POST(request: Request) {
  let url: unknown;
  try {
    ({ url } = await request.json());
  } catch {
    return Response.json({ ok: false, error: "Cuerpo de la petición inválido." }, { status: 400 });
  }
  if (typeof url !== "string" || !url.trim()) {
    return Response.json({ ok: false, error: "Ingresa la URL del programa." }, { status: 400 });
  }
  const result = await scrapePrograma(url);
  return Response.json(result, { status: result.ok ? 200 : 422 });
}
