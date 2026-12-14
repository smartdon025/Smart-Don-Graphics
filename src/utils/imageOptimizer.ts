const MAX_DATA_URL_LENGTH = 210_000;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the selected photo.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('This file does not look like a supported photo (try JPG, PNG, or WebP).'));
    img.src = src;
  });
}

async function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  const objectUrl = URL.createObjectURL(file);
  try {
    return await loadImageElement(objectUrl);
  } catch {
    const dataUrl = await readFileAsDataUrl(file);
    return await loadImageElement(dataUrl);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export interface OptimizedImageResult {
  dataUrl: string;
  approxKb: number;
  width: number;
  height: number;
}

/**
 * Resizes and compresses a photo picked from phone storage/gallery so it loads
 * fast in the portfolio and fits cleanly within Firestore document limits.
 */
export async function optimizePortfolioImage(file: File): Promise<OptimizedImageResult> {
  const hasImageExtension = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(file.name);
  if (file.type && !file.type.startsWith('image/') && !hasImageExtension) {
    throw new Error('Please choose a photo or image file (JPG, PNG, or WebP).');
  }

  const img = await loadImageFromFile(file);
  const scaleSteps = [920, 720, 560, 440];
  const qualitySteps = [0.8, 0.7, 0.58, 0.46];

  for (const maxEdge of scaleSteps) {
    const longest = Math.max(img.naturalWidth, img.naturalHeight, 1);
    const ratio = longest > maxEdge ? maxEdge / longest : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * ratio));
    const height = Math.max(1, Math.round(img.naturalHeight * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas is unavailable for image resizing.');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    for (const quality of qualitySteps) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= MAX_DATA_URL_LENGTH) {
        return {
          dataUrl,
          approxKb: Math.max(1, Math.round((dataUrl.length * 3) / 4 / 1024)),
          width,
          height,
        };
      }
    }
  }

  throw new Error('Image is still too large after compression. Try a smaller photo.');
}

/**
 * Center-crops and resizes a profile picture to a crisp 256x256 square JPEG
 * so it loads instantly in the top-right navbar avatar and syncs cleanly in Firestore.
 */
export async function optimizeAvatarImage(file: File): Promise<OptimizedImageResult> {
  const hasImageExtension = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(file.name);
  if (file.type && !file.type.startsWith('image/') && !hasImageExtension) {
    throw new Error('Please choose a valid photo (JPG, PNG, or WebP).');
  }

  const img = await loadImageFromFile(file);
  const side = Math.min(img.naturalWidth, img.naturalHeight);
  const sx = Math.max(0, Math.floor((img.naturalWidth - side) / 2));
  const sy = Math.max(0, Math.floor((img.naturalHeight - side) / 2));

  const targetSize = 256;
  const canvas = document.createElement('canvas');
  canvas.width = targetSize;
  canvas.height = targetSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas is unavailable for avatar resizing.');
  }

  ctx.fillStyle = '#14123a';
  ctx.fillRect(0, 0, targetSize, targetSize);
  ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);

  for (const quality of [0.85, 0.72, 0.58]) {
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length <= 85_000) {
      return {
        dataUrl,
        approxKb: Math.max(1, Math.round((dataUrl.length * 3) / 4 / 1024)),
        width: targetSize,
        height: targetSize,
      };
    }
  }

  throw new Error('Profile photo could not be compressed small enough. Try another image.');
}

