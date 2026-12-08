# React File Preview

[![npm version](https://img.shields.io/npm/v/%40ngotuananh2101%2Freact-file-preview?color=CB3837&logo=npm)](https://www.npmjs.com/package/@ngotuananh2101/react-file-preview)
![React 18 or 19](https://img.shields.io/badge/React-18%20%7C%2019-61DAFB?logo=react)
![TypeScript declarations included](https://img.shields.io/badge/TypeScript-types%20included-3178C6?logo=typescript)

**An embeddable, read-only React component for previewing files your app already has.** Pass a `File`, `Blob`, or supported text string. `FilePreview` does not accept file URLs or credentials, and does not upload your documents. Your app stays in control of how it obtains the content.

[Quick start](#quick-start) · [Supported formats](#supported-formats) · [Props](#props) · [Browser setup](#browser-setup) · [Development](#development)

## Quick start

[Available on npm](https://www.npmjs.com/package/@ngotuananh2101/react-file-preview). The first public release is **v0.1.0**.

For React 18 or 19 with a browser bundler such as Vite:

```sh
npm install @ngotuananh2101/react-file-preview
```

```tsx
import { FilePreview } from '@ngotuananh2101/react-file-preview';

export function AttachmentPreview({ file }: { file: File }) {
  return <FilePreview content={file} alt={file.name} theme="system" />;
}
```

A string is treated as **literal content**, not a URL. Pass its MIME type explicitly:

```tsx
<FilePreview
  content={'# Release notes\n\n- Improved document previews'}
  mimeType="text/markdown"
  initialSourceWidthPercent={40}
/>
```

## Supported formats

| Format | MIME type | Preview |
| --- | --- | --- |
| PNG, JPEG, GIF, WebP | `image/png`, `image/jpeg`, `image/gif`, `image/webp` | Zoom, rotate, and reset to fit |
| SVG | `image/svg+xml` | Read-only XML and an interactive image preview |
| HTML, Markdown | `text/html`, `text/markdown` | Source and sandboxed preview side by side |
| Plain text, CSV, CSS, and other text | `text/*` | Read-only Monaco editor; syntax highlighting for recognized types |
| JSON, XML, YAML, JavaScript | `application/json`, `application/xml`, `application/yaml`, `application/x-yaml`, `application/javascript`, and MIME suffixes `+json` and `+xml` | Read-only source; code is not executed |
| Video | `video/mp4`, `video/webm`, `video/ogg` | Playback, seeking, and volume via `@videojs/react` |
| Audio | `audio/mpeg`, `audio/wav`, `audio/x-wav`, `audio/ogg`, `audio/webm`, `audio/aac`, `audio/mp4`, `audio/flac` | Audio player via `@videojs/react` |
| Word `.docx` | `application/vnd.openxmlformats-officedocument.wordprocessingml.document` | AMIS `office-viewer`; scales down to fit the available width |
| Excel `.xlsx` | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` | AMIS `office-viewer`; sheet tabs, zoom, and cell inspection |
| Excel `.xls` (BIFF8) | `application/vnd.ms-excel` | Converted locally to XLSX, then opened in the same Excel viewer |
| PowerPoint `.pptx` | `application/vnd.openxmlformats-officedocument.presentationml.presentation` | PPTXjs; previous and next slide controls |
| PDF | `application/pdf` | PDF.js; canvas rendering and page navigation |

Word `.doc`, PowerPoint `.ppt`, and ZIP archives are not supported.

## Props

| Prop | Default | Description |
| --- | --- | --- |
| `content: Blob \| string` | Required | A `File` or `Blob`, or a literal string for text and SVG. Documents, raster images, and media require a `Blob`. |
| `mimeType?: string` | `Blob.type` | Required for strings. When both an explicit MIME type and a nonempty `Blob.type` are present, they must match after trimming and case normalization. |
| `alt?: string` | `"Image preview"` | Alternative text for images. Supply a meaningful description when the image conveys information. |
| `className?: string` | — | Class applied to the active preview or its status element. |
| `theme?: "light" \| "dark" \| "system"` | `"system"` | Follows the operating system by default. It does not recolor the original image. |
| `initialSourceWidthPercent?: number` | `50` | Initial source-pane width for HTML, Markdown, and SVG; clamped to 20–80%. |
| `locale?: string` | `"en-US"` | Excel UI only. `"zh-CN"` is also supported; other values fall back to English. Cell contents and sheet names are unchanged. |

Renderer selection uses the MIME type, **not the filename extension**. MIME parameters such as `charset` are ignored when selecting a renderer, but are included in the explicit `mimeType` versus `Blob.type` comparison.

For split previews, drag the divider or focus it and use **Left / Right**. **Home / End** move it to its limits. The panes stack at widths of `38rem` or less.

## Behavior options

Pass a reusable option instance independently of appearance:

```tsx
import { FilePreview, FilePreviewOption } from "@ngotuananh2101/react-file-preview";

const option = new FilePreviewOption({
  showErrorDetails: true,
  downloadFileName: "report.xlsx",
  allowOfficeLinks: false,
});

<FilePreview content={file} option={option} />;
```

The direct props `showErrorDetails`, `downloadFileName`, and `allowOfficeLinks` are deprecated but still supported. Each explicitly configured option takes precedence, including `false`; omitted settings fall back to the direct prop and then the default. Office links are disabled by default; only opt in for trusted files. This option does not isolate document parsers.

## Custom appearance

Pass a reusable `FilePreviewAppearance` instance. `light` and `dark` override `common` field by field; `theme="system"` selects the matching variant.

```tsx
import { FilePreview, FilePreviewAppearance } from '@ngotuananh2101/react-file-preview';

const appearance = new FilePreviewAppearance({
  common: {
    background: 'transparent',
    source: { fontSize: 14, wordWrap: 'on', lineNumbers: 'off' },
    preview: { height: '28rem', padding: 16 },
    divider: { width: 16, background: 'transparent' },
  },
  dark: {
    foreground: '#e6edf3',
    preview: { background: '#0d1117' },
    controls: { background: '#21262d', color: '#fff' },
  },
});

<FilePreview content={file} theme="system" appearance={appearance} />;
```

Preview padding and text color apply inside HTML and Markdown frames. Preview height applies to images, markup frames, and Office frames. Preview background also styles the surrounding document and media containers, without recoloring the document or changing the media skin. Control colors apply to image controls and PDF/PowerPoint navigation. `source.background` and `source.color` style the source container and fallback text; use `source.monacoTheme` to select a built-in or registered Monaco theme for the editor itself. Monaco theme selection is page-wide.

## Browser setup

- **Bundler:** The package ships ESM and TypeScript declarations. Use a bundler that supports Vite-style `?url` imports for the local PDF.js worker. Workers and renderer assets are supplied by your app's build, not loaded from a CDN.
- **Monaco:** If your app already configures Monaco workers, keep that configuration. Otherwise, with Vite, add the following to your browser entry point before mounting the preview:

  ```ts
  import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker.js?worker';

  globalThis.MonacoEnvironment = { getWorker: () => new EditorWorker() };
  ```

  Monaco's theme is shared on a page; use a consistent theme if several previews are open at once. Text falls back to a plain `<pre>` while Monaco loads or if initialization fails.
- **Content Security Policy:** If your app sets a CSP, allow `blob:` in `img-src` and `media-src` for local object URLs.

## Privacy and limitations

- HTML and Markdown previews preserve basic formatting only. Scripts, forms, styles, and external resources are removed; links are not navigable. Raw HTML in Markdown is shown as text. SVG is displayed as an image, not inserted as live SVG markup.
- Word hyperlink labels are preserved but external destinations are disabled. Other external Office relationships are rejected. Office inputs are limited to 64 MiB; OOXML packages are limited to 128 MiB uncompressed and 10,000 ZIP entries.
- Word preview prioritizes a continuous, fit-width view over exact pagination; headers and footers may not appear. Office fidelity depends on the renderer and available fonts. Legacy XLS conversion can lose some features. Embedded PowerPoint media does not play.
- The PDF preview does not include text selection, interactive annotations, or forms. Media does not autoplay and does not support HLS/DASH playlists. Playback depends on your browser's codecs.
- Text blobs are read entirely as UTF-8. Set appropriate upload limits in your app. The component does not include a modal. When the preview fails or the format is unsupported, it offers the original content as a local download. Pass `showErrorDetails` to show additional troubleshooting information, and `downloadFileName` to override the original file name (or `download` for unnamed content). Customize the link with `appearance.common.download`, `appearance.light.download`, or `appearance.dark.download` in the `FilePreviewAppearance` constructor: `{ label: 'Save file', style: { backgroundColor: '#2563eb', color: '#fff' } }`.

## Development

Use Node.js 20+ and npm:

```sh
npm ci
npm run typecheck
npm test
npm run build
node demo-server.mjs
```

The demo defaults to `http://127.0.0.1:3000`. Set `HOST` and `PORT` to override the defaults. Use its file picker to preview local documents and media.

To try the package in another app before publishing, run `npm pack` after building and install the resulting `ngotuananh2101-react-file-preview-0.1.0.tgz`.

### Publishing (maintainers)

Set `NPM_TOKEN` in a local `.env` file. Never commit the token. Verify the package contents with `npm run release:npm -- --dry-run`, then run `npm run release:npm` to build and publish the public scoped package.

## Acknowledgments

Built with [Monaco Editor](https://microsoft.github.io/monaco-editor/), [Video.js](https://videojs.org/), [AMIS office-viewer](https://github.com/baidu/amis), [PPTXjs](https://www.npmjs.com/package/@meshesha/pptxjs), and [PDF.js](https://mozilla.github.io/pdf.js/). The bundled Office viewer stylesheet comes from AMIS `office-viewer` 0.3.17 (Apache-2.0).
