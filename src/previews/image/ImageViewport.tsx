import { useEffect, useRef, useState, type CSSProperties } from 'react';

const controlButton: CSSProperties = {
  display: 'grid', placeItems: 'center', boxSizing: 'border-box',
  minWidth: 0, minHeight: 0, margin: 0, padding: 0, pointerEvents: 'auto',
  backgroundColor: 'var(--fp-control-background, revert)', color: 'var(--fp-control-color, revert)',
  fontFamily: 'system-ui, sans-serif', fontSize: '1rem', lineHeight: 1,
};

export function ImageViewport({ url, alt, className, onError }: {
  url: string; alt: string; className?: string; onError: () => void;
}) {
  const [zoom, setZoom] = useState(100);
  const [turns, setTurns] = useState(0);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [natural, setNatural] = useState({ width: 0, height: 0 });
  const viewport = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = viewport.current!;
    const measure = () => setSize({ width: node.clientWidth, height: node.clientHeight });
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const sideways = turns % 2 !== 0;
  const w = sideways ? natural.height : natural.width;
  const h = sideways ? natural.width : natural.height;
  const fit = w && h && size.width && size.height ? Math.min(1, size.width / w, size.height / h) : 0;
  const scale = fit * zoom / 100;

  return <div style={{ position: 'relative', backgroundColor: 'var(--fp-preview-background, transparent)', height: 'var(--fp-preview-height, 24rem)', minWidth: 0 }}>
    <div ref={viewport} style={{ position: 'absolute', inset: 0, overflow: 'auto' }}>
      <div style={{ minWidth: '100%', minHeight: '100%', width: scale ? w * scale : undefined, height: scale ? h * scale : undefined, display: 'grid', placeItems: 'center' }}>
        <div style={scale ? { width: w * scale, height: h * scale, position: 'relative' } : undefined}>
          <img src={url} alt={alt} className={className} onError={onError}
            onLoad={({ currentTarget }) => setNatural({ width: currentTarget.naturalWidth, height: currentTarget.naturalHeight })}
            style={scale ? { position: 'absolute', left: '50%', top: '50%', width: natural.width * scale, height: natural.height * scale, maxWidth: 'none', maxHeight: 'none', transform: `translate(-50%, -50%) rotate(${turns * 90}deg)` }
              : { display: 'block', maxWidth: '100%', maxHeight: '24rem', transform: `rotate(${turns * 90}deg) scale(${zoom / 100})` }} />
        </div>
      </div>
    </div>
    <div role="group" aria-label="Image controls" style={{ position: 'absolute', right: '.5rem', bottom: '.5rem', zIndex: 1, pointerEvents: 'none', display: 'grid', gridTemplate: 'repeat(3, 1.75rem) / repeat(3, 1.75rem)', gap: '.125rem' }}>
      <button type="button" style={{ ...controlButton, gridArea: '1 / 2' }} title="Zoom in" aria-label="Zoom in" disabled={zoom === 400} onClick={() => setZoom(n => Math.min(400, n + 25))}>+</button>
      <button type="button" style={{ ...controlButton, gridArea: '2 / 1' }} title="Rotate left" aria-label="Rotate left" onClick={() => setTurns(n => (n + 3) % 4)}>↶</button>
      <button type="button" style={{ ...controlButton, gridArea: '2 / 2' }} title="Reset to fit" aria-label="Reset to fit" onClick={() => { setTurns(0); setZoom(100); viewport.current?.scrollTo?.(0, 0); }}>⤢</button>
      <button type="button" style={{ ...controlButton, gridArea: '2 / 3' }} title="Rotate right" aria-label="Rotate right" onClick={() => setTurns(n => (n + 1) % 4)}>↷</button>
      <button type="button" style={{ ...controlButton, gridArea: '3 / 2' }} title="Zoom out" aria-label="Zoom out" disabled={zoom === 25} onClick={() => setZoom(n => Math.max(25, n - 25))}>−</button>
      <output aria-label="Zoom level" style={{ gridArea: '3 / 3', alignSelf: 'center', font: '.625rem system-ui', textAlign: 'center' }}>{zoom}%</output>
    </div>
  </div>;
}
