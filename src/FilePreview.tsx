import type { FilePreviewOption } from './FilePreviewOption.js';
'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { FailureContext, PreviewFailure } from './PreviewFailure.js';
import { AppearanceContext, type FilePreviewAppearance } from './theme/appearance.js';
import { DOCUMENT_TYPES, DocumentPreview } from './previews/document/DocumentPreview.js';
import { MarkupPreview } from './previews/markup/MarkupPreview.js';
import { TextEditor } from './previews/text/TextEditor.js';
import { ImageViewport } from './previews/image/ImageViewport.js';
import { MEDIA_TYPES, MediaPreview } from './previews/media/MediaPreview.js';
import { themeColors, usePreviewTheme, type FilePreviewTheme } from './theme/theme.js';

export interface FilePreviewProps {
  content: Blob | string;
  mimeType?: string;
  alt?: string;
  className?: string;
  initialSourceWidthPercent?: number;
  theme?: FilePreviewTheme;
  /** Excel UI locale: en-US (default) or zh-CN. */
  locale?: string;
  appearance?: FilePreviewAppearance;
  option?: FilePreviewOption;
  /** @deprecated Use option.showErrorDetails. */
  showErrorDetails?: boolean;
  /** @deprecated Use option.allowOfficeLinks for trusted files. */
  allowOfficeLinks?: boolean;
  /** @deprecated Use option.downloadFileName. */
  downloadFileName?: string;
}

const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp']);
const TEXT_MIME = /^text\/[a-z0-9!#$%&'*+.^_`|~\-]+$/;

export function FilePreview({ theme = 'system', appearance, option, ...legacyProps }: FilePreviewProps) {
  const props = {
    ...legacyProps,
    allowOfficeLinks: option?.allowOfficeLinks ?? legacyProps.allowOfficeLinks,
    showErrorDetails: option?.showErrorDetails ?? legacyProps.showErrorDetails,
    downloadFileName: option?.downloadFileName ?? legacyProps.downloadFileName,
  };
  const resolved = usePreviewTheme(theme);
  const settings = useMemo(() => appearance?.resolve(resolved) ?? {}, [appearance, resolved]);
  const style = {
    backgroundColor: settings.background ?? themeColors[resolved].backgroundColor,
    color: settings.foreground ?? themeColors[resolved].color,
    colorScheme: resolved,
    '--fp-preview-height': settings.preview?.height,
    '--fp-preview-background': settings.preview?.background,
    '--fp-control-background': settings.controls?.background,
    '--fp-control-color': settings.controls?.color,
  } as React.CSSProperties;
  return <AppearanceContext.Provider value={settings}>
    <div data-file-preview-theme={resolved} style={style}>
      <FailureContext.Provider value={props}>
        <PreviewBody {...props} resolvedTheme={resolved} />
      </FailureContext.Provider>
    </div>
  </AppearanceContext.Provider>;
}

function PreviewBody({ content, mimeType, alt = 'Image preview', className, initialSourceWidthPercent, resolvedTheme, locale, allowOfficeLinks }: FilePreviewProps & { resolvedTheme: 'light' | 'dark' }) {
  const blobType = typeof content === 'string' ? '' : content.type;
  const declared = mimeType?.trim().toLowerCase();
  const actual = blobType.trim().toLowerCase();

  if (declared !== undefined && blobType !== '' && declared !== actual) {
    return <PreviewFailure className={className} message="The provided MIME type does not match the Blob MIME type." detail={`Requested: ${declared}. File: ${actual}.`} />;
  }

  const type = declared ?? actual;
  const mime = type.split(';', 1)[0].trim();
  if (Object.hasOwn(DOCUMENT_TYPES, mime)) {
    return typeof content === 'string'
      ? <PreviewFailure className={className} message="A document preview requires a Blob." />
      : <DocumentPreview blob={content} kind={DOCUMENT_TYPES[mime as keyof typeof DOCUMENT_TYPES]} className={className} locale={locale} allowOfficeLinks={allowOfficeLinks} />;
  }
  if (MEDIA_TYPES.has(mime)) {
    return typeof content === 'string'
      ? <PreviewFailure className={className} message="A media preview requires a Blob." />
      : <MediaPreview blob={content} mime={type} className={className} />;
  }
  if (mime === 'image/svg+xml') {
    const renderSvg = (source: string) => <SvgPreview source={source} alt={alt} className={className}
      initialWidth={initialSourceWidthPercent} theme={resolvedTheme} />;
    return typeof content === 'string' ? renderSvg(content)
      : <BlobText blob={content} className={className} renderText={renderSvg} />;
  }
  if (TEXT_MIME.test(mime) || /^(?:application\/(?:json|xml|yaml|x-yaml|javascript)|[a-z0-9][a-z0-9!#$%&'*+.^_`|~-]*\/[a-z0-9][a-z0-9!#$%&'*+.^_`|~-]*\+(?:json|xml))$/.test(mime)) {
    const renderText = (source: string) => mime === 'text/html' || mime === 'text/markdown'
      ? <MarkupPreview source={source} type={mime} initialWidth={initialSourceWidthPercent} className={className} theme={resolvedTheme} />
      : <TextEditor text={source} mime={mime} className={className} theme={resolvedTheme} />;
    return typeof content === 'string' ? renderText(content)
      : <BlobText blob={content} className={className} renderText={renderText} />;
  }
  if (IMAGE_TYPES.has(type)) {
    return typeof content === 'string'
      ? <PreviewFailure className={className} message="An image preview requires a Blob." />
      : <BlobImage blob={content} alt={alt} className={className} />;
  }
  return <PreviewFailure className={className} unsupported message="MIME type not supported." detail={type ? `MIME type: ${type}` : 'No MIME type was provided.'} />;
}

type BlobProps = { blob: Blob; className?: string };
type BlobResult = { blob: Blob; value: string | null };

function BlobText({ blob, className, renderText }: BlobProps & { renderText: (text: string) => ReactNode }) {
  const [result, setResult] = useState<BlobResult>();
  useEffect(() => {
    const reader = new FileReader();
    reader.onload = () => setResult({ blob, value: typeof reader.result === 'string' ? reader.result : null });
    reader.onerror = () => setResult({ blob, value: null });
    try {
      reader.readAsText(blob, 'UTF-8');
    } catch {
      setResult({ blob, value: null });
    }
    return () => {
      reader.onload = null;
      reader.onerror = null;
      if (reader.readyState === FileReader.LOADING) reader.abort();
    };
  }, [blob]);

  if (result?.blob !== blob) return <div role="status" className={className}>Reading text…</div>;
  if (result.value === null) return <PreviewFailure className={className} message="Could not read the text." />;
  return renderText(result.value);
}

function SvgPreview({ source, alt, className, initialWidth, theme }: {
  source: string; alt: string; className?: string; initialWidth?: number; theme: 'light' | 'dark';
}) {
  const blob = useMemo(() => new Blob([source], { type: 'image/svg+xml' }), [source]);
  return <MarkupPreview source={source} type="image/svg+xml" initialWidth={initialWidth} className={className}
    theme={theme} image={<BlobImage blob={blob} alt={alt} />} />;
}

function BlobImage({ blob, alt, className }: BlobProps & { alt: string }) {
  const [result, setResult] = useState<BlobResult>();
  const [failedUrl, setFailedUrl] = useState<string>();
  useEffect(() => {
    let url: string;
    try {
      url = URL.createObjectURL(blob);
    } catch {
      setResult({ blob, value: null });
      return;
    }
    setResult({ blob, value: url });
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  if (result?.blob !== blob) return <div role="status" className={className}>Preparing image…</div>;
  const url = result.value;
  if (url === null || failedUrl === url) return <PreviewFailure className={className} message="Could not display the image." />;
  return <ImageViewport key={url} url={url} alt={alt} className={className} onError={() => setFailedUrl(url)} />;
}
