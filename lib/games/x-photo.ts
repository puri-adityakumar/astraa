import { MemoryFixedWindow } from "@/lib/rate-limit";
import { normalizeHandle } from "./leaderboard";
import { MAX_PHOTO_LENGTH } from "./social";

const MAX_BYTES = 512 * 1024;
const DAY = 86_400_000;
const instanceLimit = new MemoryFixedWindow(25, DAY, 1);
const photos = new Map<string, { until: number; value: Promise<string | null> }>();

async function download(handle: string): Promise<string | null> {
  const response = await fetch(`https://unavatar.io/x/${handle}?fallback=false`, {
    cache: "no-store",
    credentials: "omit",
    redirect: "error",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(2000),
  });
  const type = response.headers.get("content-type")?.split(";")[0]?.trim();
  if (!response.ok || !response.body ||
      !["image/jpeg", "image/png", "image/webp"].includes(type ?? "") ||
      Number(response.headers.get("content-length")) > MAX_BYTES) {
    await response.body?.cancel();
    return null;
  }

  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = response.body.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  if (size < 12) return null;
  const data = Buffer.concat(chunks);
  const raster = data.readUInt16BE(0) === 0xffd8 ||
    data.readUInt32BE(0) === 0x89504e47 ||
    (data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP");
  if (!raster) return null;

  const { default: sharp } = await import("sharp");
  const photo = await sharp(data, { limitInputPixels: 4_000_000, failOn: "warning" })
    .resize(64, 64).webp({ quality: 80 }).timeout({ seconds: 1 }).toBuffer();
  const encoded = photo.toString("base64");
  return encoded.length <= MAX_PHOTO_LENGTH ? encoded : null;
}

export async function xPhoto(input: string): Promise<string | null> {
  const handle = normalizeHandle("x", input);
  if (!handle) return null;
  const now = Date.now();
  for (const [key, entry] of photos) {
    if (entry.until <= now) photos.delete(key);
  }
  const hit = photos.get(handle);
  if (hit) return hit.value;
  if (!instanceLimit.check("unavatar")) return null;
  const entry = { until: now + DAY, value: download(handle).catch(() => null) };
  photos.set(handle, entry);
  const photo = await entry.value;
  if (!photo) entry.until = now + 15 * 60_000;
  return photo;
}
