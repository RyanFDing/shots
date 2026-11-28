// Choosing screenshots in a browser: read the picked files, hash them, and shrink each one before upload.
// Only web code imports this file (bring.web.tsx, sync.web.ts); it uses browser APIs.
import { fitWithin, hex, pickedDate, QUALITIES, TARGET_BYTES, type Picked } from "./web-import-plan";

export type PickedFile = Picked & { file: File };

const isImage = (f: File) => f.type.startsWith("image/") || /\.(png|jpe?g|webp|heic|heif|gif)$/i.test(f.name);

// SHA-256 of the original bytes: the same screenshot picked twice, or picked again next week, has the same key.
export async function readPicked(files: Iterable<File>, now = Date.now()): Promise<PickedFile[]> {
  const out: PickedFile[] = [];
  for (const file of files) {
    if (!isImage(file)) continue;
    const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
    out.push({ file, key: hex(digest), ...pickedDate(file.lastModified, now) });
  }
  return out;
}

// This browser cannot open the file as an image (HEIC outside Safari, a damaged file). Retrying never helps.
export class DecodeError extends Error {
  constructor(name: string) {
    super(`Could not open ${name}`);
    this.name = "DecodeError";
  }
}

async function decode(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; done: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return { source: bitmap, width: bitmap.width, height: bitmap.height, done: () => bitmap.close() };
    } catch {
      // Some browsers cannot make a bitmap from every format; an <img> often can.
    }
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
  } catch {
    URL.revokeObjectURL(url);
    throw new DecodeError(file.name);
  }
  return { source: img, width: img.naturalWidth, height: img.naturalHeight, done: () => URL.revokeObjectURL(url) };
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

// Long side at most 1280 px, WebP where the browser can encode it (else JPEG), stepping quality down until it is
// under about 150 KB. Cuts storage and what the model has to read.
export async function shrink(file: File): Promise<Blob> {
  const img = await decode(file);
  try {
    const size = fitWithin(img.width, img.height);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.drawImage(img.source, 0, 0, size.width, size.height);
    let best: Blob | null = null;
    for (const type of ["image/webp", "image/jpeg"]) {
      for (const q of QUALITIES) {
        const blob = await toBlob(canvas, type, q);
        // A browser that cannot encode WebP hands back a PNG instead; move on to JPEG.
        if (!blob || blob.type !== type) break;
        best = blob;
        if (blob.size <= TARGET_BYTES) return blob;
      }
      if (best) return best;
    }
    return best ?? file;
  } finally {
    img.done();
  }
}

// The screenshots chosen on bring.web.tsx, waiting for the import screen to upload them.
let queue: PickedFile[] = [];
export function queuePicked(files: PickedFile[]) {
  queue = [...queue, ...files];
}
export const queuedCount = () => queue.length;
export function takeQueued(): PickedFile[] {
  const out = queue;
  queue = [];
  return out;
}
