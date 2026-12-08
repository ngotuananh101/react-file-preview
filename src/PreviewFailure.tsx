import { createContext, useContext, useEffect, useState } from 'react';
import { AppearanceContext } from './theme/appearance.js';

export const FailureContext = createContext<{ content: Blob | string; mimeType?: string; downloadFileName?: string; showErrorDetails?: boolean } | null>(null);

export function PreviewFailure({ message, detail, unsupported, className }: { message: string; detail?: string; unsupported?: boolean; className?: string }) {
  const options = useContext(FailureContext);
  const { download, fallback } = useContext(AppearanceContext);
  const content = options?.content;
  const mimeType = options?.mimeType;
  const [downloadUrl, setDownloadUrl] = useState<{ content: Blob | string; mimeType?: string; url: string }>();
  useEffect(() => {
    if (content === undefined) return;
    let url: string;
    try {
      url = URL.createObjectURL(typeof content === 'string' ? new Blob([content], { type: mimeType || 'text/plain' }) : content);
    } catch { return; }
    setDownloadUrl({ content, mimeType, url });
    return () => URL.revokeObjectURL(url);
  }, [content, mimeType]);

  const name = options?.downloadFileName || (typeof File !== 'undefined' && content instanceof File ? content.name : 'download');
  const url = downloadUrl && downloadUrl.content === content && downloadUrl.mimeType === mimeType ? downloadUrl.url : undefined;
  return <div className={className} style={{ textAlign: fallback?.align, ...fallback?.style }}>
    <div role={unsupported ? 'status' : 'alert'}>{message}{options?.showErrorDetails && detail ? <div>{detail}</div> : null}</div>
    {url && <a href={url} download={name} style={{ display: 'inline-block', marginTop: 8, padding: '6px 12px', border: '1px solid currentColor', borderRadius: 4, color: 'inherit', textDecoration: 'none', ...download?.style }}>{download?.label ?? 'Download'}</a>}
  </div>;
}
