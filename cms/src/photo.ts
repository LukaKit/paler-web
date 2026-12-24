/** Longest side of a stored photo; enough to see damage, small enough for free storage. */
const MAX_SIDE = 1600;

export function fitWithin(width: number, height: number, max = MAX_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

function encode(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, 0.82));
}

/** Shrinks a photo in the browser. WebP where the browser can write it, JPEG in Safari. */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  Object.assign(canvas, fitWithin(image.width, image.height));
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const webp = await encode(canvas, "image/webp");
  // A browser without WebP support returns a PNG instead.
  const blob = webp?.type === "image/webp" ? webp : await encode(canvas, "image/jpeg");
  if (!blob) throw new Error("The photo could not be converted");
  return blob;
}
