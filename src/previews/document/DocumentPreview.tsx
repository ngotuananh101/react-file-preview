import { parseFragment, serialize, type DefaultTreeAdapterMap } from 'parse5';
import { PreviewFailure } from '../../PreviewFailure.js';
import { unzipSync, zipSync, strToU8 } from 'fflate';
import { useEffect, useRef, useState } from 'react';

export const DOCUMENT_TYPES = {
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'application/vnd.ms-excel': 'xls',
  'application/pdf': 'pdf',
} as const;
export type DocumentKind = typeof DOCUMENT_TYPES[keyof typeof DOCUMENT_TYPES];
const csp = "default-src 'none'; script-src 'none'; frame-src 'none'; img-src data: blob:; font-src data: blob:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";
const shell = `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><body style="margin:0"></body>`;

function prepareOfficePackage(data: ArrayBuffer, kind: Exclude<DocumentKind, 'pdf'>) {
  let total = 0;
  let entries = 0;
  const parts = unzipSync(new Uint8Array(data), { filter: file => {
    total += file.originalSize;
    if (++entries > 10000 || total > 128 * 1024 * 1024) throw Error('Office package exceeds limits');
    if (/\.rels$/i.test(file.name) && file.originalSize > 2 * 1024 * 1024) throw Error('Relationship part exceeds limits');
    return /\.rels$/i.test(file.name);
  } });
  const replacements: Record<string, Uint8Array> = Object.create(null);
  for (const [name, part] of Object.entries(parts)) {
    const xml = new DOMParser().parseFromString(new TextDecoder().decode(part), 'application/xml');
    if (xml.querySelector('parsererror')) throw Error('Invalid Office relationship');
    let changed = false;
    for (const rel of [...xml.getElementsByTagNameNS('*', 'Relationship')]) {
      const target = rel.getAttribute('Target') ?? '';
      const normalized = target.replace(/[\s\u0000-\u001f]/g, '');
      const external = /^external$/i.test(rel.getAttribute('TargetMode')?.trim() ?? '') || /^(?:[a-z][a-z\d+.-]*:|[\\/]{2})/i.test(normalized);
      if (!external) continue;
      const type = rel.getAttribute('Type');
      if (kind !== 'docx' || ![
        'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink',
        'http://purl.oclc.org/ooxml/officeDocument/relationships/hyperlink',
      ].some(allowed => type === allowed)) throw Error('External Office relationship');
      rel.remove();
      changed = true;
    }
    if (changed) replacements[name] = strToU8(new XMLSerializer().serializeToString(xml));
  }
  if (!Object.keys(replacements).length) return data;
  return zipSync(Object.assign(unzipSync(new Uint8Array(data)), replacements), { level: 0 }).slice().buffer as ArrayBuffer;
}

function configureSlideLinks(html: string, enabled: boolean): string {
  const fragment = parseFragment(html);
  const nodes: DefaultTreeAdapterMap['node'][] = [fragment];
  while (nodes.length) {
    const node = nodes.pop()!;
    if ('tagName' in node && (node.tagName === 'a' || node.tagName === 'area')) {
      node.attrs = node.attrs.filter(({ name }) => !(enabled ? ['target', 'rel', 'ping', 'download'] : ['href', 'target', 'ping', 'download']).includes(name));
      if (enabled) {
        const href = node.attrs.find(attr => attr.name === 'href');
        if (href && /^https?:\/\//i.test(href.value.trim())) {
          node.attrs.push({ name: 'target', value: '_blank' }, { name: 'rel', value: 'noopener noreferrer' });
        } else {
          node.attrs = node.attrs.filter(attr => attr.name !== 'href');
        }
      }
    }
    if ('childNodes' in node) for (const child of node.childNodes) nodes.push(child);
    if ('tagName' in node && node.tagName === 'template' && 'content' in node) nodes.push(node.content as DefaultTreeAdapterMap['documentFragment']);
  }
  return serialize(fragment);
}

function blockSpreadsheetLinkActivation(event: MouseEvent) {
  // AMIS opens detected cell URLs in its canvas area's bubbling mouseup handler.
  // Keep mousedown, keyboard, and controls outside the grid unchanged.
  const target = event.target as Element | null;
  if (target?.closest?.('.ov-excel-content')) event.stopPropagation();
}

export function DocumentPreview({ blob, kind, className, locale, allowOfficeLinks = false }: { blob: Blob; kind: DocumentKind; className?: string; locale?: string; allowOfficeLinks?: boolean }) {
  return kind === 'pdf' ? <PdfPreview blob={blob} className={className} /> : <OfficePreview key={String(allowOfficeLinks)} allowOfficeLinks={allowOfficeLinks} blob={blob} kind={kind} className={className} excelLocale={(kind === 'xlsx' || kind === 'xls') && locale === 'zh-CN' ? 'zh-CN' : 'en-US'} />;
}

function OfficePreview({ blob, kind, className, excelLocale, allowOfficeLinks }: { blob: Blob; kind: Exclude<DocumentKind, 'pdf'>; className?: string; excelLocale: 'en-US' | 'zh-CN'; allowOfficeLinks: boolean }) {
  const spreadsheet = kind === 'xlsx' || kind === 'xls';
  const [slide, setSlide] = useState(0);
  const [deck, setDeck] = useState<{ blob: Blob; slides: string[]; css: string }>();
  const [failed, setFailed] = useState<Blob>();
  const [loaded, setLoaded] = useState<Blob>();
  const [frame, setFrame] = useState<HTMLIFrameElement>();
  useEffect(() => {
    let active = true;
    let destroy: (() => void) | undefined;
    let mount: HTMLDivElement | undefined;
    let layoutObserver: ResizeObserver | undefined;
    let resumeLayout: (() => void) | undefined;
    setSlide(0);
    void (async () => {
      try {
        if (blob.size > 64 * 1024 * 1024) throw Error('Office file exceeds limits');
        const original = await blob.arrayBuffer();
        if (!active) return;
        const data = kind === 'xls' ? original : prepareOfficePackage(original, kind);
        if (!active) return;
        if (kind === 'pptx') {
          const { renderToHtml, BASE_CSS } = await import('@meshesha/pptxjs');
          if (!active) return;
          const result = await renderToHtml(data, { externalMedia: false, mediaProcess: false, limits: { maxUncompressedSize: 128 * 1024 * 1024, maxEntries: 10000 } });
          if (!result.slides.length) throw Error('Empty presentation');
          if (active) setDeck({ blob, slides: result.slides.map(item => configureSlideLinks(item.html, allowOfficeLinks)), css: BASE_CSS + result.css });
        } else if (frame?.contentDocument) {
          const [{ Word, Excel, createOfficeViewer }, { default: css }] = await Promise.all([import('office-viewer'), import('./office-viewer-style.js')]);
          if (!active) return;
          const doc = frame.contentDocument;
          const styles = doc.createElement('style');
          styles.textContent = css.replace(/\/\*#\s*sourceMappingURL=[\s\S]*?\*\//g, '');
          mount = doc.createElement('div');
          if (spreadsheet) {
            if (!allowOfficeLinks) mount.addEventListener('mouseup', blockSpreadsheetLinkActivation, true);
            styles.textContent += '\n.ov-excel-sheet-tab-bar__status { display: none; }';
            doc.documentElement.style.overflow = 'hidden';
            doc.body.style.overflow = 'hidden';
            mount.style.width = '100%';
            mount.style.height = '100vh';
          }
          doc.body.replaceChildren(styles, mount);
          let viewer;
          if (kind === 'xls') {
            const { default: ZipPackageParser } = await import('office-viewer/lib/package/ZipPackageParser');
            if (!active) return;
            const signature = new Uint8Array(data, 0, Math.min(8, data.byteLength));
            if (String(signature) !== '208,207,17,224,161,177,26,225') throw Error('Expected a binary XLS file');
            const parser = new ZipPackageParser();
            const load = parser.load.bind(parser);
            parser.load = bytes => load(prepareOfficePackage(bytes, 'xlsx'));
            const converted = await createOfficeViewer(data, {}, 'workbook.xls', parser);
            if (!(converted instanceof Excel)) throw Error('Invalid XLS workbook');
            if (!active) { converted.destroy(); return; }
            viewer = converted;
          } else {
            viewer = kind === 'docx' ? new Word(data, { enableVar: false }) : new Excel(data, undefined);
          }
          destroy = () => { viewer.destroy(); styles.remove(); };
          if (viewer instanceof Excel) await viewer.loadExcel();
          if (!active) return;
          if (spreadsheet) {
            const root = mount;
            const hasLayout = () => root.clientWidth > 0 && root.clientHeight > 66;
            if (!hasLayout()) await new Promise<void>(resolve => {
              layoutObserver = new ResizeObserver(() => {
                if (hasLayout()) { layoutObserver?.disconnect(); resolve(); }
              });
              layoutObserver.observe(root);
              resumeLayout = resolve;
            });
          }
          if (!active) return;
          if (viewer instanceof Excel) await viewer.render(mount, { locale: excelLocale, editable: false });
          else {
            await viewer.render(mount);
            if (!active) return;
            const content = mount;
            const viewport = doc.documentElement;
            const fit = () => {
              const available = viewport.clientWidth;
              if (!available) return;
              content.style.zoom = '1';
              content.style.width = `${available}px`;
              const natural = Math.max(available, content.scrollWidth);
              content.style.width = `${natural}px`;
              content.style.zoom = String(Math.min(1, (available - (natural > available ? 1 : 0)) / natural));
            };
            doc.body.style.overflowX = 'clip';
            fit();
            layoutObserver = new ResizeObserver(fit);
            layoutObserver.observe(frame);
          }
          if (active) setLoaded(blob);
        }
      } catch {
        if (active) setFailed(blob);
      }
    })();
    return () => { active = false; layoutObserver?.disconnect(); resumeLayout?.(); destroy?.(); mount?.remove(); };
  }, [blob, kind, frame, excelLocale, spreadsheet, allowOfficeLinks]);

  const label = `${kind.toUpperCase()} preview`;
  const current = deck?.blob === blob ? deck : undefined;
  return <div className={className} style={{ backgroundColor: 'var(--fp-preview-background, transparent)' }}>
    {failed === blob ? <PreviewFailure message="Could not open this document." detail="The file could not be read or rendered. It may be damaged, exceed preview limits, or reference an external resource." /> :
      kind === 'pptx' ? current ? <>
        <iframe title={label} sandbox={allowOfficeLinks ? 'allow-popups' : ''} style={{ width: '100%', height: 'var(--fp-preview-height, 28rem)', border: 0 }}
          srcDoc={`${shell}<style>${current.css.replace(/<\/style/gi, '<\\/style')}</style>${current.slides[slide] ?? ''}`} />
        <PageControls index={slide} count={current.slides.length} setIndex={setSlide} />
      </> : <div role="status">Preparing document…</div> : <>
        {loaded !== blob && <div role="status">Preparing document…</div>}
        <iframe title={label} sandbox={spreadsheet ? 'allow-same-origin allow-scripts' : 'allow-same-origin'} srcDoc={shell}
          onLoad={event => setFrame(event.currentTarget)} style={{ display: 'block', visibility: loaded === blob ? 'visible' : 'hidden', width: '100%', height: 'var(--fp-preview-height, 28rem)', border: 0 }} />
      </>}
  </div>;
}

const navigationButton = { backgroundColor: 'var(--fp-control-background, revert)', color: 'var(--fp-control-color, revert)' };

function PageControls({ index, count, setIndex }: { index: number; count: number; setIndex: (index: number) => void }) {
  return <div role="group" aria-label="Page navigation">
    <button type="button" style={navigationButton} disabled={index <= 0} onClick={() => setIndex(index - 1)}>Previous</button>
    <output aria-live="polite">{index + 1} / {count}</output>
    <button type="button" style={navigationButton} disabled={index + 1 >= count} onClick={() => setIndex(index + 1)}>Next</button>
  </div>;
}

function PdfPreview({ blob, className }: { blob: Blob; className?: string }) {
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  const [document, setDocument] = useState<{ blob: Blob; pdf: import('pdfjs-dist').PDFDocumentProxy }>();
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let active = true;
    let task: import('pdfjs-dist').PDFDocumentLoadingTask | undefined;
    setIndex(0);
    setFailed(false);
    void (async () => {
      try {
        const [pdfjs, { default: workerUrl }, data] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url'), blob.arrayBuffer()]);
        if (!active) return;
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
        task = pdfjs.getDocument({ data, isEvalSupported: false, enableXfa: false, useSystemFonts: true });
        const pdf = await task.promise;
        if (active) setDocument({ blob, pdf });
      } catch {
        if (active) setFailed(true);
      }
    })();
    return () => {
      active = false;
      void task?.destroy().catch(() => {});
    };
  }, [blob]);
  const pdf = document?.blob === blob ? document.pdf : undefined;
  useEffect(() => {
    if (!pdf) return;
    let active = true;
    let render: import('pdfjs-dist').RenderTask | undefined;
    void pdf.getPage(index + 1).then(page => {
      if (!active || !canvas.current) return;
      const elem = canvas.current;
      const original = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: Math.min(1.5, 1600 / Math.max(original.width, original.height)) });
      elem.width = viewport.width;
      elem.height = viewport.height;
      const canvasContext = elem.getContext('2d');
      if (!canvasContext) throw Error('Canvas unavailable');
      render = page.render({ canvasContext, viewport, annotationMode: 0 });
      return render.promise;
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; render?.cancel(); };
  }, [pdf, index]);
  return <div className={className} style={{ backgroundColor: 'var(--fp-preview-background, transparent)' }}>
    {failed ? <PreviewFailure message="Could not open this PDF." detail="PDF.js could not load or render the document." /> : !pdf ? <div role="status">Preparing PDF…</div> : <>
      <canvas ref={canvas} aria-label={`PDF page ${index + 1}`} style={{ display: 'block', maxWidth: '100%', height: 'auto', marginInline: 'auto' }} />
      <PageControls index={index} count={pdf.numPages} setIndex={setIndex} />
    </>}
  </div>;
}
