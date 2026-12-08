import { PreviewFailure } from '../../PreviewFailure.js';
import { AppearanceContext } from '../../theme/appearance.js';
import { useContext, useMemo, useState } from 'react';
import { Marked } from 'marked';
import { TextEditor } from '../text/TextEditor.js';
import { themeColors } from '../../theme/theme.js';
import { parseFragment, type DefaultTreeAdapterMap } from 'parse5';

export type MarkupType = 'text/html' | 'text/markdown';

const escapeText = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const markdown = new Marked({ renderer: { html: ({ text }) => escapeText(text) } });
const allowed = new Set('a abbr b blockquote br caption code dd del details div dl dt em figcaption figure h1 h2 h3 h4 h5 h6 hr i kbd li mark ol p pre s samp small span strong sub summary sup table tbody td tfoot th thead tr u ul var'.split(' '));
const discard = new Set(['script', 'style', 'template', 'textarea', 'title', 'noscript', 'iframe', 'object', 'form']);
const htmlNamespace = 'http://www.w3.org/1999/xhtml';

// Rebuild from text and known HTML tags only. Never copy input attributes.
function safeFragment(html: string) {
  type Node = DefaultTreeAdapterMap['childNode'];
  const work: (Node | string)[] = parseFragment(html).childNodes.slice().reverse();
  const output: string[] = [];
  while (work.length) {
    const node = work.pop()!;
    if (typeof node === 'string') { output.push(node); continue; }
    if ('value' in node) { output.push(escapeText(node.value)); continue; }
    if (!('tagName' in node) || node.namespaceURI !== htmlNamespace || discard.has(node.tagName)) continue;
    const tag = node.tagName;
    if (allowed.has(tag)) {
      output.push(`<${tag}>`);
      if (tag === 'br' || tag === 'hr') continue;
      work.push(`</${tag}>`);
    }
    for (let i = node.childNodes.length - 1; i >= 0; i--) work.push(node.childNodes[i]);
  }
  return output.join('');
}

const dividerWidth = 24;
const layout = `
.fp-markup { container-type:inline-size; }
.fp-markup-grid { display:grid; grid-template-columns:minmax(0,var(--fp-source)) var(--fp-divider-width, ${dividerWidth}px) minmax(0,var(--fp-preview)); overflow:hidden; }
.fp-markup-panel { min-width:0; overflow:hidden; }
.fp-markup-svg { min-width:0; }
.fp-markup-error { padding:1rem; }
.fp-markup-divider { position:relative; display:grid; place-items:center; background:var(--fp-divider-bg, transparent); color:var(--fp-divider-color, inherit); cursor:col-resize; touch-action:none; user-select:none; border-radius:6px; }
.fp-markup-divider::before { content:''; position:absolute; inset-block:12px; width:1px; background:currentColor; opacity:.17; }
.fp-markup-divider::after { content:''; z-index:1; width:10px; height:36px; border:1px solid currentColor; border-radius:999px; background:var(--fp-bg); opacity:.55; }
.fp-markup-divider:is(:hover,:active,:focus-visible)::after { opacity:1; }
.fp-markup-divider:focus-visible { outline:2px solid currentColor; outline-offset:-2px; }
@container (max-width:38rem) {
  .fp-markup-grid { grid-template-columns:minmax(0,1fr); }
  .fp-markup-panel:last-child { border-top:1px solid color-mix(in srgb,currentColor 18%,transparent); }
  .fp-markup-divider { display:none; }
}`;
const clamp = (value: number) => Number.isFinite(value) ? Math.min(80, Math.max(20, Math.round(value))) : 50;

export function MarkupPreview({ source, type, initialWidth, className, theme, image }: {
  source: string; type: MarkupType | 'image/svg+xml'; initialWidth?: number; className?: string; theme: 'light' | 'dark'; image?: React.ReactNode;
}) {
  const appearance = useContext(AppearanceContext);
  const [width, setWidth] = useState(() => clamp(initialWidth ?? 50));
  const doc = useMemo(() => {
    if (type === 'image/svg+xml') return null;
    try {
      const html = type === 'text/html' ? source : markdown.parse(source, { async: false });
      return safeFragment(html);
    } catch {
      return null;
    }
  }, [source, type]);

  const safeColor = (value: string | undefined, fallback: string) =>
    value && /^[\w\s#.,%()+/-]+$/.test(value) ? value : fallback;
  const color = safeColor(appearance.preview?.color ?? appearance.foreground, themeColors[theme].color);
  const backgroundColor = safeColor(appearance.preview?.background ?? appearance.background, themeColors[theme].backgroundColor);
  const padding = Number.isFinite(appearance.preview?.padding) ? Math.max(0, appearance.preview!.padding!) + 'px' : '1rem';
  const dragWidth = appearance.divider?.width;
  const effectiveDividerWidth = typeof dragWidth === 'number' && Number.isFinite(dragWidth) ? Math.max(0, dragWidth) : dividerWidth;
  const previewDoc = doc === null ? null : `<!doctype html><meta charset="utf-8"><meta name="color-scheme" content="${theme}"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><body style="margin:0;padding:${padding};color:${color};background-color:${backgroundColor};overflow-wrap:anywhere">${doc}</body>`;

  return <div className={className}>
    <div className="fp-markup">
      <style>{layout}</style>
      <div className="fp-markup-grid" style={{ '--fp-source': `${width}fr`, '--fp-preview': `${100 - width}fr`, '--fp-bg': backgroundColor, '--fp-divider-width': `${effectiveDividerWidth}px`, '--fp-divider-bg': appearance.divider?.background, '--fp-divider-color': appearance.divider?.color } as React.CSSProperties}>
        <section className="fp-markup-panel" aria-label="Source">
          <TextEditor text={source} mime={type} theme={theme} />
        </section>
        <div className="fp-markup-divider" role="separator" tabIndex={0} aria-label="Source width" aria-orientation="vertical"
          aria-valuemin={20} aria-valuemax={80} aria-valuenow={width}
          onKeyDown={(event) => {
            const key = event.key;
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) return;
            event.preventDefault();
            setWidth((current) => key === 'Home' ? 20 : key === 'End' ? 80 : clamp(current + (key === 'ArrowRight' ? 5 : -5)));
          }}
          onPointerDown={(event) => {
            if (event.button !== 0 || !event.isPrimary) return;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
            const grid = event.currentTarget.parentElement!;
            const left = grid.getBoundingClientRect().left + grid.clientLeft;
            const available = grid.clientWidth - effectiveDividerWidth;
            if (available > 0) setWidth(clamp(100 * (event.clientX - left - effectiveDividerWidth / 2) / available));
          }} />
        <section className="fp-markup-panel" aria-label="Preview" style={{ backgroundColor: appearance.preview?.background, color: appearance.preview?.color }}>
          {type === 'image/svg+xml' ? <div className="fp-markup-svg">{image}</div> : previewDoc === null ? <PreviewFailure className="fp-markup-error" message="Could not render the preview." detail="The markup renderer could not process the source." /> :
            <iframe title="Preview" sandbox="" srcDoc={previewDoc} style={{ display: 'block', width: '100%', height: 'var(--fp-preview-height, 24rem)', border: 0 }} />}
        </section>
      </div>
    </div>
  </div>;
}
