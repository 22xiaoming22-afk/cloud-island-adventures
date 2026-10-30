'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { drawIsolatedFrame, loadSpriteFrameRegistry } from '@/modules/Room/spriteFrameIsolation';
import { staticStorySpiritSource, type StorySpiritCharacter } from './storySpiritSources';

type Props = {
  character: StorySpiritCharacter;
  className?: string;
  style?: CSSProperties;
  onReady?: () => void;
  /** The caller should show the unchanged canonical portrait OUTSIDE the scene.
   * There is deliberately no opaque-portrait or different-species fallback. */
  onUnavailable?: () => void;
};

const images = new Map<string, Promise<HTMLImageElement>>();
function sourceImage(url: string) {
  let pending = images.get(url);
  if (!pending) {
    pending = new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new window.Image();
      image.decoding = 'async';
      image.onload = () => { void image.decode().then(() => resolve(image), reject); };
      image.onerror = () => reject(new Error('Story spirit image unavailable'));
      image.src = url;
    });
    images.set(url, pending);
    void pending.catch(() => images.delete(url));
  }
  return pending;
}

/** One static transparent pose, rendered once after decode. No clock, RAF loop,
 * pose deformation, image swapping, audio, save data, or world-specific import. */
export function StaticStorySpirit({ character, className, style, onReady, onUnavailable }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const callbacks = useRef({ onReady, onUnavailable });
  useEffect(() => { callbacks.current = { onReady, onUnavailable }; }, [onReady, onUnavailable]);
  const pose = staticStorySpiritSource(character);

  useEffect(() => {
    let disposed = false;
    const canvas = canvasRef.current;
    if (!pose || !canvas) {
      callbacks.current.onUnavailable?.();
      return;
    }
    const paint = async () => {
      const [image, registry] = await Promise.all([
        sourceImage(pose.source),
        pose.registered
          ? loadSpriteFrameRegistry('/assets/cultivation/creature-frame-fits-v1.json')
          : Promise.resolve(undefined),
      ]);
      if (disposed) return;
      if (image.naturalWidth !== pose.sourceWidth || image.naturalHeight !== pose.sourceHeight)
        throw new Error('Story spirit source changed; recheck its frame registration');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Story spirit canvas unavailable');
      const scale = Math.min(1, 512 / Math.max(pose.bounds.w, pose.bounds.h));
      canvas.width = Math.max(1, Math.round(pose.bounds.w * scale));
      canvas.height = Math.max(1, Math.round(pose.bounds.h * scale));
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.save();
      ctx.scale(scale, scale);
      ctx.translate(-pose.bounds.x, -pose.bounds.y);
      if (pose.registered) {
        const bank = registry?.[pose.source];
        if (!drawIsolatedFrame(ctx, image, bank, pose.frame, pose.region, {
          x: 0, y: 0, w: pose.region.w, h: pose.region.h,
        })) throw new Error('Story spirit frame registration unavailable');
      } else {
        ctx.drawImage(image, pose.region.x, pose.region.y, pose.region.w, pose.region.h,
          0, 0, pose.region.w, pose.region.h);
      }
      ctx.restore();
      canvas.dataset.status = 'ready';
      callbacks.current.onReady?.();
    };
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    canvas.dataset.status = 'loading';
    void paint().catch(() => {
      if (!disposed) {
        canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
        canvas.dataset.status = 'unavailable';
        callbacks.current.onUnavailable?.();
      }
    });
    return () => { disposed = true; };
  }, [pose]);

  if (!pose) return null;
  return <canvas ref={canvasRef} className={className}
    width={Math.max(1, Math.round(pose.bounds.w * Math.min(1, 512 / Math.max(pose.bounds.w, pose.bounds.h))))}
    height={Math.max(1, Math.round(pose.bounds.h * Math.min(1, 512 / Math.max(pose.bounds.w, pose.bounds.h))))}
    style={{ display: 'block', ...style }} role="img" aria-label={character.name}
    data-story-spirit={character.name} />;
}

