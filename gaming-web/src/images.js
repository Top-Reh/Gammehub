import { api, mediaUrl } from './api';

// Image fields hold either a string (a link, or "/uploads/…" for something already stored)
// or { file, preview } for a picture chosen on this device and not uploaded yet.

export const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';
const MAX_PICK = 25 * 1024 * 1024; // before shrinking
const MAX_UPLOAD = 5 * 1024 * 1024; // what the server accepts

export const previewOf = (value) => (typeof value === 'string' ? mediaUrl(value) : value?.preview ?? '');
export const discard = (value) => value?.preview && URL.revokeObjectURL(value.preview);

// Scales a photo down to `maxSide` and re-encodes it, so a 10 MB phone photo uploads in a moment.
async function shrink(file, maxSide) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  // Browsers that can't write WebP (older Safari) return a PNG instead; both are fine.
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85));
  return blob && blob.size < file.size ? new File([blob], 'image', { type: blob.type }) : file;
}

// Checks and shrinks a chosen file. Throws an Error with a message for the user.
export async function prepareImage(file, maxSide = 1600) {
  if (!ACCEPT.split(',').includes(file.type)) throw new Error('Please choose a JPG, PNG, WebP or GIF image.');
  if (file.size > MAX_PICK) throw new Error('That image is too big. Please choose one under 25 MB.');
  let ready = file;
  if (file.type !== 'image/gif') { // drawing a GIF would lose its animation
    try {
      ready = await shrink(file, maxSide);
    } catch {
      throw new Error('That file could not be opened as an image.');
    }
  }
  if (ready.size > MAX_UPLOAD) throw new Error('That image is too big. GIFs must be under 5 MB.');
  return { file: ready, preview: URL.createObjectURL(ready) };
}

// Stores a chosen picture and returns its address; links are returned unchanged. Admins only.
export async function uploadImage(value) {
  if (!value?.file) return value ?? '';
  const body = new FormData();
  body.append('image', value.file);
  return (await api.post('/uploads', body)).data.url;
}
