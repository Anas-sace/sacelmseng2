/**
 * Client-side image compression helper so avatars, payment proofs, and custom
 * payment QR codes stay well within Firestore document size caps.
 */
export async function compressImageToDataUrl(
  file: File,
  options: { maxWidth?: number; maxHeight?: number; quality?: number; maxBytes?: number } = {}
): Promise<string> {
  const { maxWidth = 960, maxHeight = 960, quality = 0.78, maxBytes = 380000 } = options;

  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (JPG, PNG, or WebP).');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Image is too large (max 12 MB).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode the selected image.'));
    el.src = dataUrl;
  });

  let width = img.naturalWidth;
  let height = img.naturalHeight;
  const ratio = Math.min(1, maxWidth / width, maxHeight / height);
  width = Math.max(1, Math.round(width * ratio));
  height = Math.max(1, Math.round(height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable in this browser.');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  let q = quality;
  let result = canvas.toDataURL('image/jpeg', q);
  while (result.length > maxBytes && q > 0.35) {
    q -= 0.1;
    result = canvas.toDataURL('image/jpeg', q);
  }
  if (result.length > maxBytes) {
    const smaller = document.createElement('canvas');
    smaller.width = Math.round(width * 0.72);
    smaller.height = Math.round(height * 0.72);
    const sCtx = smaller.getContext('2d');
    if (sCtx) {
      sCtx.fillStyle = '#FFFFFF';
      sCtx.fillRect(0, 0, smaller.width, smaller.height);
      sCtx.drawImage(img, 0, 0, smaller.width, smaller.height);
      result = smaller.toDataURL('image/jpeg', 0.65);
    }
  }
  if (result.length > 520000) {
    throw new Error('Compressed image is still too large. Please pick a smaller screenshot.');
  }
  return result;
}
