import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';

const html = `<!doctype html>
<html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>FilePreview demo</title>
<style>body{font:1rem system-ui;margin:2rem auto;padding:0 1rem;max-width:72rem}button,input,select{font:inherit;margin:.3rem}.preview{margin-top:1rem}img.preview{max-width:100%;box-sizing:border-box}</style>
<div id="demo"></div><script type="module" src="/file-preview-demo.js"></script></html>`;

const client = `
import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { FilePreview, FilePreviewAppearance, FilePreviewOption } from '/src/index.ts';
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker.js?worker';
globalThis.MonacoEnvironment = { getWorker: () => new EditorWorker() };
const samples = {
  'application/json': JSON.stringify({ name: 'FilePreview', readOnly: true }, null, 2),
  'image/svg+xml': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100" width="320"><rect width="160" height="100" rx="12" fill="#2563eb"/><circle cx="80" cy="50" r="28" fill="#fde047"/></svg>',
  'text/html': '<h1>Xin chào!</h1><p>Đây là <strong>HTML</strong>.</p><ul><li>Kéo vạch chia để đổi chiều rộng.</li></ul>',
  'text/markdown': '# Xin chào!\\n\\nĐây là **Markdown**.\\n\\n- Kéo vạch chia để đổi chiều rộng.',
  'text/plain': '<strong>Hiển thị nguyên văn</strong>\\n  # Không render Markdown',
};
import { MEDIA_TYPES } from '/src/previews/media/MediaPreview.tsx';
import { DOCUMENT_TYPES } from '/src/previews/document/DocumentPreview.tsx';
const types = [...Object.keys(samples), 'image/png', 'image/jpeg', 'image/gif', 'image/webp', ...MEDIA_TYPES, ...Object.keys(DOCUMENT_TYPES)];
function Demo() {
  const [sample, setSample] = useState('text/markdown');
  const [file, setFile] = useState(null);
  const [mime, setMime] = useState('');
  const [theme, setTheme] = useState('system');
  const [details, setDetails] = useState(false);
  const [align, setAlign] = useState('start');
  const [downloadName, setDownloadName] = useState('');
  const [downloadLabel, setDownloadLabel] = useState('');
  const [buttonColor, setButtonColor] = useState('#2563eb');
  const [buttonText, setButtonText] = useState('#ffffff');
  const appearance = new FilePreviewAppearance({ common: {
    fallback: { align },
    download: { label: downloadLabel || undefined, style: { backgroundColor: buttonColor, color: buttonText } },
  } });
  return h('main', null,
    h('h1', null, 'FilePreview demo'),
    h('p', null, 'Chọn một mẫu hoặc mở file trên máy. File không được tải lên server.'),
    ...Object.keys(samples).map(type => h('button', { key: type, type: 'button', onClick: () => { setSample(type); setFile(null); setMime(''); } }, type)),
    h('div', null, h('label', null, 'File cục bộ: ', h('input', { type: 'file', onChange: event => {
      setFile(event.currentTarget.files?.[0] ?? null);
      setMime('');
      event.currentTarget.value = '';
    } }))),
    file && h('label', null, file.name + ' — MIME: ', h('select', { value: mime, onChange: event => setMime(event.target.value) },
      h('option', { value: '' }, 'Dùng MIME của file: ' + (file.type || '(trống)')),
      ...types.map(type => h('option', { key: type, value: type }, type)))),
    h('label', null, 'Giao diện: ', h('select', { value: theme, onChange: event => setTheme(event.target.value) },
      h('option', { value: 'system' }, 'Theo hệ thống'), h('option', { value: 'light' }, 'Sáng'), h('option', { value: 'dark' }, 'Tối'))),
    h('fieldset', null,
      h('legend', null, 'Thông báo và tải xuống'),
      h('button', { type: 'button', onClick: () => { setFile(null); setMime(''); setSample('application/x-preview-demo'); } }, 'Thử định dạng không hỗ trợ'),
      h('label', null, h('input', { type: 'checkbox', checked: details, onChange: e => setDetails(e.target.checked) }), 'Hiện chi tiết lỗi'),
      h('label', null, 'Căn ngang: ', h('select', { value: align, onChange: e => setAlign(e.target.value) },
        ...[['start', 'Đầu dòng'], ['center', 'Giữa'], ['end', 'Cuối dòng']].map(([value, label]) => h('option', { key: value, value }, label)))),
      h('label', null, 'Tên file tải: ', h('input', { value: downloadName, onChange: e => setDownloadName(e.target.value), placeholder: 'Tên tự động' })),
      h('label', null, 'Nhãn nút: ', h('input', { value: downloadLabel, onChange: e => setDownloadLabel(e.target.value), placeholder: 'Download' })),
      h('label', null, 'Nền nút: ', h('input', { type: 'color', value: buttonColor, onChange: e => setButtonColor(e.target.value) })),
      h('label', null, 'Chữ nút: ', h('input', { type: 'color', value: buttonText, onChange: e => setButtonText(e.target.value) }))),
    h(FilePreview, { theme, appearance, option: new FilePreviewOption({ showErrorDetails: details, downloadFileName: downloadName || undefined }), className: 'preview', content: file ?? samples[sample] ?? 'Unsupported preview demo', mimeType: file ? mime || undefined : sample, alt: file?.name, initialSourceWidthPercent: 45 }));
}
createRoot(document.getElementById('demo')).render(h(Demo));`;

const port = Number(process.env.PORT ?? '3000');
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

const server = await createServer({
  root: fileURLToPath(new URL('.', import.meta.url)),
  configFile: false,
  resolve: { dedupe: ['react', 'react-dom'] },
  optimizeDeps: {
    include: ['react', 'react-dom/client', 'react/jsx-dev-runtime', '@videojs/react/audio', '@videojs/react/video', 'marked', 'parse5', 'monaco-editor/esm/vs/editor/editor.api.js', 'monaco-editor/esm/vs/basic-languages/monaco.contribution.js'],
  },
  publicDir: false,
  esbuild: { jsx: 'automatic' },
  server: {
    host: process.env.HOST ?? '127.0.0.1',
    port,
    strictPort: true,
    allowedHosts: ['preview-8080.ponta.dev'],
  },
  plugins: [{
    name: 'file-preview-demo',
    configureServer(vite) {
      vite.middlewares.use(async (req, res, next) => {
        res.setHeader('Cache-Control', 'no-store');
        try {
          if (req.url === '/') {
            const body = await vite.transformIndexHtml('/', html);
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(body);
          } else if (req.url === '/file-preview-demo.js') {
            const result = await vite.transformRequest('/file-preview-demo.js');
            res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
            res.end(result.code);
          } else next();
        } catch (error) { next(error); }
      });
    },
    resolveId(id) {
      if (id === '/file-preview-demo.js') return fileURLToPath(new URL('./file-preview-demo.js', import.meta.url));
    },
    load(id) {
      if (id === fileURLToPath(new URL('./file-preview-demo.js', import.meta.url))) return client;
    },
  }],
});
await server.listen();
server.printUrls();
