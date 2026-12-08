import { PreviewFailure } from '../../PreviewFailure.js';
import { useEffect, useState, type ComponentType } from 'react';

export const MEDIA_TYPES = new Set([
  'video/mp4', 'video/webm', 'video/ogg',
  'audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/webm', 'audio/aac', 'audio/mp4', 'audio/flac',
]);

type PlayerProps = { url: string; onError: () => void };

async function loadPlayer(audio: boolean): Promise<ComponentType<PlayerProps>> {
  if (audio) {
    const [{ AudioPlayer, AudioSkin, Audio }] = await Promise.all([
      import('@videojs/react/audio'), import('@videojs/react/audio/skin.css'),
    ]);
    return ({ url, onError }) => <AudioPlayer><AudioSkin>
      <Audio src={url} preload="metadata" autoPlay={false} aria-label="Audio preview" onError={onError} />
    </AudioSkin></AudioPlayer>;
  }
  const [{ VideoPlayer, VideoSkin, Video }] = await Promise.all([
    import('@videojs/react/video'), import('@videojs/react/video/skin.css'),
  ]);
  return ({ url, onError }) => <VideoPlayer><VideoSkin>
    <Video src={url} preload="metadata" autoPlay={false} playsInline aria-label="Video preview" onError={onError} />
  </VideoSkin></VideoPlayer>;
}

type Result = { blob: Blob; audio: boolean; player?: ComponentType<PlayerProps>; url?: string };

export function MediaPreview({ blob, mime, className }: { blob: Blob; mime: string; className?: string }) {
  const audio = mime.startsWith('audio/');
  const [result, setResult] = useState<Result>();
  const [failedUrl, setFailedUrl] = useState<string>();
  useEffect(() => {
    let active = true;
    let url: string | undefined;
    void loadPlayer(audio).then((player) => {
      if (!active) return;
      url = URL.createObjectURL(blob);
      setResult({ blob, audio, player, url });
    }).catch(() => {
      if (active) setResult({ blob, audio });
    });
    return () => {
      active = false;
      if (url !== undefined) URL.revokeObjectURL(url);
    };
  }, [blob, audio]);

  if (result?.blob !== blob || result.audio !== audio) return <div className={className} role="status">Preparing media…</div>;
  const { player: Player, url } = result;
  if (!Player || !url || url === failedUrl) return <PreviewFailure className={className} message="Could not play this file." detail="The media may be damaged or use a codec your browser does not support." />;
  return <div className={className} style={{ backgroundColor: 'var(--fp-preview-background, transparent)' }}><Player key={url} url={url} onError={() => setFailedUrl(url)} /></div>;
}
