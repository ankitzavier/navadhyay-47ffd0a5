// Attachments for notes — kept inside each note object in localStorage.
// Cap totals so localStorage doesn't blow past the 5 MB browser quota.

export type AttachmentKind = 'image' | 'file' | 'link';

export interface NoteAttachment {
  id: string;
  kind: AttachmentKind;
  name: string;
  /** Inline base64 for image/file (`data:`); for links this is the http(s) URL. */
  url: string;
  mime?: string;
  /** Byte size of original file (for display). */
  size?: number;
}

export const MAX_ATTACHMENTS_PER_NOTE = 10;
export const MAX_IMAGE_BYTES = 600 * 1024;   // ~600 KB after compression
export const MAX_FILE_BYTES = 800 * 1024;    // ~800 KB raw for inline file embed

export function bytesLabel(n?: number) {
  if (!n) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export async function imageFileToDataUrl(file: File, maxDim = 1280, quality = 0.82): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return fileToDataUrl(file);
  const { width, height } = bitmap;
  const scale = Math.min(1, maxDim / Math.max(width, height));
  const w = Math.round(width * scale);
  const h = Math.round(height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return fileToDataUrl(file);
  ctx.drawImage(bitmap, 0, 0, w, h);
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  // If still too big, drop quality progressively
  let q = quality;
  while (dataUrl.length * 0.75 > MAX_IMAGE_BYTES && q > 0.4) {
    q -= 0.1;
    dataUrl = canvas.toDataURL('image/jpeg', q);
  }
  return dataUrl;
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

export function makeLinkAttachment(rawUrl: string, label?: string): NoteAttachment | null {
  let url = rawUrl.trim();
  if (!url) return null;
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  try { new URL(url); } catch { return null; }
  return {
    id: crypto.randomUUID(),
    kind: 'link',
    name: (label?.trim() || url).slice(0, 120),
    url,
  };
}

export async function makeImageAttachment(file: File): Promise<NoteAttachment> {
  const dataUrl = await imageFileToDataUrl(file);
  return {
    id: crypto.randomUUID(),
    kind: 'image',
    name: file.name || 'image',
    url: dataUrl,
    mime: file.type || 'image/jpeg',
    size: file.size,
  };
}

export async function makeFileAttachment(file: File): Promise<NoteAttachment | { error: string }> {
  if (file.size > MAX_FILE_BYTES * 3) {
    return { error: `${file.name} is too large to embed (${bytesLabel(file.size)}). Limit ~2.4 MB.` };
  }
  const dataUrl = await fileToDataUrl(file);
  return {
    id: crypto.randomUUID(),
    kind: 'file',
    name: file.name || 'file',
    url: dataUrl,
    mime: file.type || 'application/octet-stream',
    size: file.size,
  };
}

export function isImageMime(mime?: string) {
  return !!mime && mime.startsWith('image/');
}
