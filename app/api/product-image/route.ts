import { inspectPage, loadProductPhoto, normalizePublicUrl } from "@/lib/preview";

export const preferredRegion = "fra1";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  if (searchParams.get("debug") === "1") {
    const page = normalizePublicUrl(searchParams.get("page") ?? "");
    if (!page) return Response.json({ error: "bad url" }, { status: 400 });
    return Response.json(await inspectPage(page), {
      headers: { "Cache-Control": "no-store" },
    });
  }
  const sources = [searchParams.get("src"), searchParams.get("page")]
    .filter((value): value is string => Boolean(value))
    .map((value) => normalizePublicUrl(value))
    .filter((value): value is URL => Boolean(value));

  if (sources.length === 0) {
    return new Response(null, { status: 400 });
  }

  const photo = await loadProductPhoto(sources);
  if (!photo) {
    return new Response(null, {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const body = new ArrayBuffer(photo.bytes.byteLength);
  new Uint8Array(body).set(photo.bytes);

  return new Response(body, {
    headers: {
      "Content-Type": photo.type,
      "Cache-Control": "public, max-age=86400, s-maxage=604800",
    },
  });
}
