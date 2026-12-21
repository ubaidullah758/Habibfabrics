const MAX_IMAGE_BYTES = 500 * 1024;

function isImageFile(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  if (!file.type && /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(file.name)) return true;
  return false;
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (!isImageFile(file)) {
      reject(new Error('Please select an image file.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => resolve(img);
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/** Converts an image to WebP (falling back to JPEG on browsers without WebP encoding) <= 500 KB. */
export async function compressImageToWebPBlob(file: File, maxDimension = 1400): Promise<Blob> {
  const img = await loadImage(file);
  const canvas = document.createElement('canvas');
  const initialScale = Math.min(1, maxDimension / Math.max(img.width, img.height));
  let width = Math.max(1, Math.round(img.width * initialScale));
  let height = Math.max(1, Math.round(img.height * initialScale));
  const qualities = [0.84, 0.78, 0.72, 0.66, 0.60, 0.54, 0.48];

  const renderAs = (mime: 'image/webp' | 'image/jpeg', quality: number): Promise<Blob> =>
    new Promise((resolve, reject) => {
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Image processing is not supported in this browser.'));
        return;
      }
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Could not process captured image.'));
          } else {
            resolve(blob);
          }
        },
        mime,
        quality
      );
    });

  let useMime: 'image/webp' | 'image/jpeg' = 'image/webp';
  for (let dimensionPass = 0; dimensionPass < 8; dimensionPass += 1) {
    for (const quality of qualities) {
      let blob = await renderAs(useMime, quality);
      if (useMime === 'image/webp' && blob.type !== 'image/webp') {
        useMime = 'image/jpeg';
        blob = await renderAs('image/jpeg', quality);
      }
      if (blob.size <= MAX_IMAGE_BYTES) return blob;
    }
    width = Math.max(240, Math.round(width * 0.82));
    height = Math.max(240, Math.round(height * 0.82));
  }

  throw new Error('This image could not be compressed below 500 KB. Please choose a smaller image.');
}

/** Legacy helper retained for register/import screens that still need a data URL. */
export async function compressImageToWebP(file: File, maxDimension = 1400): Promise<string> {
  const blob = await compressImageToWebPBlob(file, maxDimension);
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read compressed image.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });
}

export const MAX_IMAGE_UPLOAD_BYTES = MAX_IMAGE_BYTES;
