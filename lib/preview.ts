import { fetch as networkFetch } from "undici";

const MAX_IMAGE_BYTES = 4_000_000;
const MAX_HTML_CHARS = 2_000_000;

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

function isPrivateHost(hostname: string) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "0.0.0.0" ||
    host === "::1"
  ) {
    return true;
  }

  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!ipv4) return false;
  const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return false;
}

export function normalizePublicUrl(value: string) {
  const trimmed = value.trim();
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const url = new URL(withProtocol);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (isPrivateHost(url.hostname)) return null;
    if (url.toString().length > 2000) return null;
    return url;
  } catch {
    return null;
  }
}

function decodeEntities(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCodePoint(Number(code)),
    )
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) =>
      String.fromCodePoint(parseInt(code, 16)),
    );
}

function attr(tag: string, name: string) {
  const match = tag.match(
    new RegExp(`${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"),
  );
  const value = match?.[1] ?? match?.[2];
  return value ? decodeEntities(value).trim() : "";
}

function tags(html: string, name: string) {
  return html.match(new RegExp(`<${name}\\b[^>]*>`, "gi")) ?? [];
}

function metaImage(html: string) {
  const keys = [
    "og:image:secure_url",
    "og:image:url",
    "og:image",
    "twitter:image",
    "twitter:image:src",
  ];
  for (const key of keys) {
    for (const tag of tags(html, "meta")) {
      const id = attr(tag, "property") || attr(tag, "name");
      if (id.toLowerCase() === key) {
        const content = attr(tag, "content");
        if (content) return content;
      }
    }
  }
  for (const tag of tags(html, "link")) {
    if (attr(tag, "rel").toLowerCase().split(/\s+/).includes("image_src")) {
      const href = attr(tag, "href");
      if (href) return href;
    }
  }
  return "";
}

function pushImage(value: unknown, found: string[]) {
  if (typeof value === "string") {
    found.push(value);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => pushImage(item, found));
    return;
  }
  if (value && typeof value === "object" && "url" in value) {
    pushImage((value as { url: unknown }).url, found);
  }
}

function jsonLdImages(html: string) {
  const found: string[] = [];
  const scripts =
    html.match(
      /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi,
    ) ?? [];
  for (const script of scripts) {
    const body = script.replace(/^<script\b[^>]*>/i, "").replace(/<\/script>$/i, "");
    try {
      const data = JSON.parse(body) as unknown;
      const walk = (node: unknown) => {
        if (Array.isArray(node)) {
          node.forEach(walk);
          return;
        }
        if (!node || typeof node !== "object") return;
        const record = node as Record<string, unknown>;
        if ("image" in record) pushImage(record.image, found);
        Object.values(record).forEach((value) => {
          if (value && typeof value === "object") walk(value);
        });
      };
      walk(data);
    } catch {
      continue;
    }
  }
  return found;
}

function resolveImageCandidate(raw: string, base: URL) {
  try {
    const image = new URL(decodeEntities(raw), base);
    if (image.protocol !== "http:" && image.protocol !== "https:") return null;
    if (isPrivateHost(image.hostname) || image.toString().length > 2000) return null;
    return image;
  } catch {
    return null;
  }
}

function headerImages(header: string | null, base: URL) {
  if (!header) return [];
  const images: URL[] = [];
  for (const part of header.split(/,(?=\s*<)/)) {
    const target = part.match(/<([^>]+)>/)?.[1];
    if (!target) continue;
    const kind = `${part.match(/\brel="([^"]*)"/i)?.[1] ?? ""} ${part.match(/\bas="([^"]*)"/i)?.[1] ?? ""}`;
    if (!kind.toLowerCase().includes("image")) continue;
    const image = resolveImageCandidate(target, base);
    if (image) images.push(image);
  }
  return images;
}

function discoverImages(html: string, base: URL) {
  const raw = [metaImage(html), ...jsonLdImages(html)].filter(Boolean);
  const images: URL[] = [];
  for (const value of raw) {
    const image = resolveImageCandidate(value, base);
    if (image) images.push(image);
  }
  return images;
}

type Photo = { bytes: Uint8Array; type: string };

async function readLimited(
  body: {
    getReader(): {
      read(): Promise<{ done: boolean; value?: Uint8Array }>;
      cancel(): Promise<void>;
    };
  } | null,
  max: number,
  keepPrefix: boolean,
) {
  const reader = body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (total < max) {
    const { done, value } = await reader.read();
    if (done || !value) break;
    const room = max - total;
    if (value.byteLength > room) {
      if (!keepPrefix) {
        await reader.cancel().catch(() => undefined);
        return null;
      }
      chunks.push(value.subarray(0, room));
      total += room;
      break;
    }
    chunks.push(value);
    total += value.byteLength;
  }
  await reader.cancel().catch(() => undefined);
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

async function fetchResource(
  url: URL,
  referer?: string,
): Promise<
  | { kind: "image"; photo: Photo }
  | { kind: "page"; images: URL[]; page: URL }
  | null
> {
  try {
    let current = url;

    for (let redirect = 0; redirect < 5; redirect += 1) {
      if (isPrivateHost(current.hostname)) return null;
      const imageRequest =
        Boolean(referer) ||
        /\.(avif|bmp|gif|jpe?g|png|webp)$/i.test(current.pathname);
      const response = await networkFetch(current, {
        redirect: "manual",
        signal: AbortSignal.timeout(7000),
        headers: {
          Accept: imageRequest
            ? "image/avif,image/webp,image/apng,image/*,*/*;q=0.8"
            : "text/html,application/xhtml+xml,image/avif,image/webp,image/*;q=0.8",
          "Accept-Encoding": "identity",
          "Accept-Language": "uk-UA,uk;q=0.9,en;q=0.8",
          "User-Agent": USER_AGENT,
          ...(referer ? { Referer: referer } : {}),
        },
      });

      const hinted = headerImages(response.headers.get("link"), current);

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        await response.body?.cancel().catch(() => undefined);
        if (!location) return null;
        current = new URL(location, current);
        continue;
      }

      if (!response.ok || isPrivateHost(current.hostname)) {
        await response.body?.cancel().catch(() => undefined);
        if (!imageRequest && hinted.length === 0) {
          const head = await networkFetch(current, {
            method: "HEAD",
            redirect: "manual",
            signal: AbortSignal.timeout(7000),
            headers: {
              Accept: "text/html",
              "Accept-Encoding": "identity",
              "User-Agent": USER_AGENT,
            },
          });
          const fromHead = headerImages(head.headers.get("link"), current);
          await head.body?.cancel().catch(() => undefined);
          if (fromHead.length > 0) {
            return { kind: "page", images: fromHead, page: current };
          }
        }
        if (hinted.length > 0) return { kind: "page", images: hinted, page: current };
        return null;
      }

      const type = (response.headers.get("content-type") ?? "")
        .split(";")[0]
        .trim()
        .toLowerCase();

      if (type.startsWith("image/")) {
        const bytes = await readLimited(response.body, MAX_IMAGE_BYTES, false);
        if (!bytes?.byteLength) return null;
        return {
          kind: "image",
          photo: { bytes, type: type === "image/jpg" ? "image/jpeg" : type },
        };
      }

      if (!type.includes("html")) {
        await response.body?.cancel().catch(() => undefined);
        if (hinted.length > 0) return { kind: "page", images: hinted, page: current };
        return null;
      }

      const bytes = await readLimited(response.body, MAX_HTML_CHARS, true);
      const html = new TextDecoder().decode(bytes ?? new Uint8Array());
      const images = [...discoverImages(html, current), ...hinted];
      return { kind: "page", images, page: current };
    }

    return null;
  } catch {
    return null;
  }
}

type Job = { url: URL; referer?: string };

function wortenSku(page: URL) {
  const host = page.hostname.toLowerCase().replace(/^www\./, "");
  if (host !== "worten.pt") return null;
  return page.pathname.match(/-(\d{5,12})\/?$/)?.[1] ?? null;
}

async function shopImages(page: URL) {
  const sku = wortenSku(page);
  if (!sku) return [];
  try {
    const api = new URL("https://www.worten.pt/worten-api/products/details");
    api.searchParams.set("id", sku);
    api.searchParams.set("ref", "sku");
    const response = await networkFetch(api, {
      redirect: "follow",
      signal: AbortSignal.timeout(7000),
      headers: {
        Accept: "application/json",
        "Accept-Encoding": "identity",
        "User-Agent": USER_AGENT,
      },
    });
    const bytes = await readLimited(response.body, 200_000, true);
    const json = new TextDecoder().decode(bytes ?? new Uint8Array());
    const hash = json.match(/"default"\s*:\s*"([a-f0-9]{40})"/)?.[1];
    if (!hash) return [];
    const image = resolveImageCandidate(`https://www.worten.pt/i/${hash}`, page);
    return image ? [image] : [];
  } catch {
    return [];
  }
}

export async function loadProductPhoto(sources: URL[]) {
  const seen = new Set<string>();
  const queue: Job[] = [];
  for (const source of sources) {
    const key = source.toString();
    if (seen.has(key)) continue;
    seen.add(key);
    queue.push({ url: source });
  }

  for (const source of sources) {
    for (const image of await shopImages(source)) {
      const key = image.toString();
      if (seen.has(key)) continue;
      seen.add(key);
      queue.unshift({ url: image, referer: source.toString() });
    }
  }

  for (let hop = 0; hop < 4 && queue.length > 0; hop += 1) {
    const current = queue.shift();
    if (!current) break;
    const result = await fetchResource(current.url, current.referer);
    if (!result) continue;
    if (result.kind === "image") return result.photo;
    const page = result.page.toString();
    for (const image of result.images.reverse()) {
      const key = image.toString();
      if (seen.has(key)) continue;
      seen.add(key);
      queue.unshift({ url: image, referer: page });
    }
  }

  return null;
}

export async function inspectPage(pageUrl: URL) {
  try {
    const response = await networkFetch(pageUrl, {
      redirect: "manual",
      signal: AbortSignal.timeout(7000),
      headers: {
        Accept: "text/html",
        "Accept-Encoding": "identity",
        "User-Agent": USER_AGENT,
      },
    });
    const link = response.headers.get("link") ?? "";
    await response.body?.cancel().catch(() => undefined);
    const head = await networkFetch(pageUrl, {
      method: "HEAD",
      redirect: "manual",
      signal: AbortSignal.timeout(7000),
      headers: {
        Accept: "text/html",
        "Accept-Encoding": "identity",
        "User-Agent": USER_AGENT,
      },
    });
    const headLink = head.headers.get("link") ?? "";
    await head.body?.cancel().catch(() => undefined);
    const sku = wortenSku(pageUrl);
    let apiStatus = 0;
    let apiHash = "";
    if (sku) {
      const api = new URL("https://www.worten.pt/worten-api/products/details");
      api.searchParams.set("id", sku);
      api.searchParams.set("ref", "sku");
      const details = await networkFetch(api, {
        redirect: "follow",
        signal: AbortSignal.timeout(7000),
        headers: { Accept: "application/json", "User-Agent": USER_AGENT },
      });
      apiStatus = details.status;
      const body = new TextDecoder().decode(
        (await readLimited(details.body, 20_000, true)) ?? new Uint8Array(),
      );
      apiHash = body.match(/"default"\s*:\s*"([a-f0-9]{40})"/)?.[1] ?? "";
    }
    return {
      status: response.status,
      link,
      headStatus: head.status,
      headLink,
      apiStatus,
      apiHash,
    };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "failed" };
  }
}

export async function fetchPreviewImage(pageUrl: URL) {
  const photoSource = await fetchResource(pageUrl);
  if (!photoSource) return null;
  if (photoSource.kind === "image") return pageUrl.toString();
  return photoSource.images[0]?.toString() ?? null;
}
