import { PortfolioSample } from '../data/siteData';

function slugifyTitle(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 36) || 'design'
  );
}

function loadHtmlImage(src: string, useCors: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (useCors) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load design image.'));
    img.src = src;
  });
}

async function loadDrawableImage(
  src: string,
): Promise<{ img: HTMLImageElement | null; cleanup?: () => void }> {
  if (src.startsWith('data:') || src.startsWith('/')) {
    try {
      const img = await loadHtmlImage(src, false);
      return { img };
    } catch {
      return { img: null };
    }
  }

  try {
    const img = await loadHtmlImage(src, true);
    return { img };
  } catch {
    try {
      const response = await fetch(src, { mode: 'cors' });
      if (!response.ok) return { img: null };
      const blob = await response.blob();
      const objUrl = URL.createObjectURL(blob);
      const img = await loadHtmlImage(objUrl, false);
      return { img, cleanup: () => URL.revokeObjectURL(objUrl) };
    } catch {
      return { img: null };
    }
  }
}

export async function createWatermarkedReferenceBlob(
  sample: PortfolioSample,
  clientName?: string,
): Promise<Blob> {
  const { img, cleanup } = await loadDrawableImage(sample.image);

  try {
    const maxWidth = 1080;
    const srcW = Math.max(1, img?.naturalWidth || 900);
    const srcH = Math.max(1, img?.naturalHeight || 1125);
    const scale = Math.min(1, maxWidth / srcW);
    const drawW = Math.round(srcW * scale);
    const drawH = Math.round(srcH * scale);
    const footerH = Math.max(52, Math.round(drawW * 0.068));

    const canvas = document.createElement('canvas');
    canvas.width = drawW;
    canvas.height = drawH + footerH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is unavailable.');
    }

    ctx.fillStyle = '#14123a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (img) {
      ctx.drawImage(img, 0, 0, drawW, drawH);
    } else {
      ctx.fillStyle = '#1f1b58';
      ctx.fillRect(0, 0, drawW, drawH);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = `700 ${Math.max(20, Math.round(drawW * 0.035))}px sans-serif`;
      ctx.fillText(sample.title, drawW / 2, drawH / 2 - 12);
      ctx.fillStyle = '#ffb400';
      ctx.font = `600 ${Math.max(14, Math.round(drawW * 0.022))}px sans-serif`;
      ctx.fillText(sample.cat, drawW / 2, drawH / 2 + 22);
    }

    // Compact, subtle studio watermark across the reference
    ctx.save();
    ctx.translate(drawW / 2, drawH / 2);
    ctx.rotate(-Math.PI / 7);
    ctx.font = `700 ${Math.max(12, Math.round(drawW * 0.018))}px sans-serif`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.textAlign = 'center';
    ctx.fillText('Smart Don Graphics', 0, 0);
    ctx.restore();

    // Slim bottom reference strip
    ctx.fillStyle = '#14123a';
    ctx.fillRect(0, drawH, drawW, footerH);
    ctx.fillStyle = '#ffb400';
    ctx.fillRect(0, drawH, drawW, 3);

    const padX = Math.max(16, Math.round(drawW * 0.028));
    const titleFontSize = Math.max(13, Math.round(drawW * 0.02));
    const subFontSize = Math.max(10, Math.round(drawW * 0.014));

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${titleFontSize}px sans-serif`;
    ctx.fillText(
      `Ref: ${sample.title}`.slice(0, 46),
      padX,
      drawH + Math.round(footerH * 0.36),
    );

    ctx.fillStyle = '#ffb400';
    ctx.font = `600 ${subFontSize}px sans-serif`;
    const subLine = clientName?.trim()
      ? `${sample.cat} · For ${clientName.trim().slice(0, 26)}`
      : `${sample.cat} · Sample #${sample.id + 1}`;
    ctx.fillText(subLine, padX, drawH + Math.round(footerH * 0.72));

    ctx.textAlign = 'right';
    ctx.fillStyle = '#cfcbff';
    ctx.font = `600 ${subFontSize}px sans-serif`;
    ctx.fillText('Smart Don Graphics', drawW - padX, drawH + Math.round(footerH * 0.54));

    return await new Promise<Blob>((resolve, reject) => {
      try {
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error('Could not export reference picture.'));
          },
          'image/png',
        );
      } catch (err) {
        reject(err instanceof Error ? err : new Error('Image export blocked by browser.'));
      }
    });
  } finally {
    cleanup?.();
  }
}

export function canShareReferenceFiles(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    const probe = new File([new Uint8Array(1)], 'probe.png', { type: 'image/png' });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

export async function shareReferencePicture(
  sample: PortfolioSample,
  captionText: string,
  clientName?: string,
): Promise<'shared' | 'unsupported' | 'aborted'> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return 'unsupported';
  }
  try {
    const blob = await createWatermarkedReferenceBlob(sample, clientName);
    const filename = `smartdon-ref-${slugifyTitle(sample.title)}.png`;
    const file = new File([blob], filename, { type: 'image/png' });
    if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      await navigator.share({
        files: [file],
        title: `Similar Design Request: ${sample.title}`,
        text: captionText,
      });
      return 'shared';
    }
    return 'unsupported';
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return 'aborted';
    }
    return 'unsupported';
  }
}

export async function copyReferencePictureToClipboard(
  sample: PortfolioSample,
  clientName?: string,
): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard ||
    typeof navigator.clipboard.write !== 'function' ||
    typeof ClipboardItem === 'undefined'
  ) {
    return false;
  }
  try {
    const blob = await createWatermarkedReferenceBlob(sample, clientName);
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch {
    return false;
  }
}

export async function downloadReferencePicture(
  sample: PortfolioSample,
  clientName?: string,
): Promise<void> {
  const blob = await createWatermarkedReferenceBlob(sample, clientName);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `smartdon-ref-${slugifyTitle(sample.title)}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
