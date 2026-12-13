/**
 * Asset Resolver & Sprite Cutout Pipeline
 * ============================================================================
 * 1. Automatically detects user drop-in files placed inside `/assets/` or
 *    `/src/assets/custom/` via Vite's build-time glob (zero 404 requests when empty).
 * 2. Accepts direct `http(s)://`, `data:`, or bundled `/src/assets/images/...` paths.
 * 3. For bundled painted `.jpg` character portraits shot on a uniform dark matte,
 *    performs a one-time exterior edge flood-fill alpha cutout on an offscreen canvas
 *    so the character composites cleanly as a transparent sprite over Layer 1.
 *    Native `.png` / `.webp` sprites skip chroma keying and preserve their alpha.
 */

const discoveredCustomAssets: Record<string, string> = {
  ...import.meta.glob('/assets/**/*.{png,jpg,jpeg,webp}', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
  ...import.meta.glob('/src/assets/custom/**/*.{png,jpg,jpeg,webp}', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
};

export interface ResolvedAsset {
  url: string | null;
  isCustomDropIn: boolean;
  needsBackdropKeying: boolean;
}

function normalizePath(path: string): string {
  return path.startsWith('/') ? path : `/${path}`;
}

export function resolveVisualAsset(customPath?: string, fallbackSrc?: string): ResolvedAsset {
  if (customPath) {
    // Allow direct external URLs or data URIs pasted into storyData.js
    if (/^(https?:\/\/|data:)/i.test(customPath)) {
      const lower = customPath.toLowerCase();
      return {
        url: customPath,
        isCustomDropIn: true,
        needsBackdropKeying: false,
      };
    }

    const normalized = normalizePath(customPath);
    if (discoveredCustomAssets[normalized]) {
      return {
        url: discoveredCustomAssets[normalized],
        isCustomDropIn: true,
        needsBackdropKeying: false,
      };
    }

    const altCustom = normalized.replace(/^\/assets\//, '/src/assets/custom/');
    if (discoveredCustomAssets[altCustom]) {
      return {
        url: discoveredCustomAssets[altCustom],
        isCustomDropIn: true,
        needsBackdropKeying: false,
      };
    }
  }

  if (fallbackSrc) {
    const isJpeg = /\.jpe?g($|\?)/i.test(fallbackSrc);
    return {
      url: fallbackSrc,
      isCustomDropIn: false,
      needsBackdropKeying: isJpeg,
    };
  }

  return {
    url: null,
    isCustomDropIn: false,
    needsBackdropKeying: false,
  };
}

const cutoutCache = new Map<string, Promise<string>>();

/**
 * Removes a uniform dark exterior matte from a painted `.jpg` character portrait
 * using edge-seeded BFS flood fill so interior dark clothing/hair remains 100% solid.
 */
export function getKeyedCharacterSprite(src: string): Promise<string> {
  const existing = cutoutCache.get(src);
  if (existing) return existing;

  const task = new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';

    img.onload = () => {
      try {
        const maxH = 760;
        const scale = img.naturalHeight > maxH ? maxH / img.naturalHeight : 1;
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        // Average top-left and top-right corners to sample matte color
        const tlIdx = 0;
        const trIdx = (w - 1) * 4;
        const bgR = Math.round((data[tlIdx] + data[trIdx]) / 2);
        const bgG = Math.round((data[tlIdx + 1] + data[trIdx + 1]) / 2);
        const bgB = Math.round((data[tlIdx + 2] + data[trIdx + 2]) / 2);

        const total = w * h;
        const visited = new Uint8Array(total);
        const isBackground = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const hardTolSq = 24 * 24;

        const trySeed = (x: number, y: number) => {
          const p = y * w + x;
          if (visited[p]) return;
          const idx = p * 4;
          const dr = data[idx] - bgR;
          const dg = data[idx + 1] - bgG;
          const db = data[idx + 2] - bgB;
          if (dr * dr + dg * dg + db * db <= hardTolSq) {
            visited[p] = 1;
            isBackground[p] = 1;
            queue[tail++] = p;
          }
        };

        // Seed top, left, and right borders (not bottom, where trench coat meets frame edge)
        for (let x = 0; x < w; x++) {
          trySeed(x, 0);
        }
        for (let y = 0; y < h; y++) {
          trySeed(0, y);
          trySeed(w - 1, y);
        }

        while (head < tail) {
          const p = queue[head++];
          const x = p % w;
          const y = (p - x) / w;

          const neighbors = [
            x > 0 ? p - 1 : -1,
            x < w - 1 ? p + 1 : -1,
            y > 0 ? p - w : -1,
            y < h - 1 ? p + w : -1,
          ];

          for (let i = 0; i < 4; i++) {
            const np = neighbors[i];
            if (np < 0 || visited[np]) continue;
            visited[np] = 1;
            const idx = np * 4;
            const dr = data[idx] - bgR;
            const dg = data[idx + 1] - bgG;
            const db = data[idx + 2] - bgB;
            if (dr * dr + dg * dg + db * db <= hardTolSq) {
              isBackground[np] = 1;
              queue[tail++] = np;
            }
          }
        }

        // Apply transparency to background + 1px soft anti-alias feather on boundary pixels
        for (let p = 0; p < total; p++) {
          if (isBackground[p]) {
            data[p * 4 + 3] = 0;
            continue;
          }
          const x = p % w;
          const y = (p - x) / w;
          const touchesBg =
            (x > 0 && isBackground[p - 1]) ||
            (x < w - 1 && isBackground[p + 1]) ||
            (y > 0 && isBackground[p - w]) ||
            (y < h - 1 && isBackground[p + w]);

          if (touchesBg) {
            const idx = p * 4;
            const dr = data[idx] - bgR;
            const dg = data[idx + 1] - bgG;
            const db = data[idx + 2] - bgB;
            const dist = Math.sqrt(dr * dr + dg * dg + db * db);
            const alpha = Math.max(0, Math.min(255, Math.round(((dist - 16) / 28) * 255)));
            data[idx + 3] = alpha;
          }
        }

        // Smooth bottom fade over last 12% so waist cut melts cleanly behind the dialogue bar
        const fadeStart = Math.floor(h * 0.86);
        const fadeRange = Math.max(1, h - fadeStart);
        for (let y = fadeStart; y < h; y++) {
          const factor = 1 - (y - fadeStart) / fadeRange;
          for (let x = 0; x < w; x++) {
            const aIdx = (y * w + x) * 4 + 3;
            data[aIdx] = Math.round(data[aIdx] * factor);
          }
        }

        ctx.putImageData(imageData, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(src);
      }
    };

    img.onerror = () => reject(new Error(`Failed to load sprite: ${src}`));
    img.src = src;
  });

  cutoutCache.set(src, task);
  return task;
}
