import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { FilePreview } from '../src';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it.each(['video/mp4', 'audio/mpeg'])('mounts a React player for %s and revokes replaced and unmounted sources', async (type) => {
  const create = vi.fn().mockReturnValueOnce('blob:first').mockReturnValueOnce('blob:second').mockReturnValue('blob:download');
  const revoke = vi.fn();
  vi.stubGlobal('URL', class extends URL { static createObjectURL = create; static revokeObjectURL = revoke; });
  // jsdom exposes audioTracks as an array, not the browser's EventTarget track list.
  const tracks = Object.assign(new EventTarget(), { [Symbol.iterator]: () => [][Symbol.iterator]() });
  vi.spyOn(HTMLMediaElement.prototype, 'audioTracks', 'get').mockReturnValue(tracks as unknown as HTMLMediaElement['audioTracks']);
  const audio = type.startsWith('audio/');
  const label = audio ? 'Audio preview' : 'Video preview';
  const { rerender, unmount } = render(<FilePreview content={new Blob(['first'], { type })} />);
  const first = await screen.findByLabelText(label);
  expect(first.tagName).toBe(audio ? 'AUDIO' : 'VIDEO');
  expect(first.getAttribute('src')).toBe('blob:first');
  expect(first.hasAttribute('autoplay')).toBe(false);
  rerender(<FilePreview content={new Blob(['second'], { type })} />);
  const second = await screen.findByLabelText(label);
  expect(second.getAttribute('src')).toBe('blob:second');
  expect(first.isConnected).toBe(false);
  expect(revoke.mock.calls).toEqual([['blob:first']]);
  fireEvent.error(second);
  expect(screen.getByRole('alert').textContent).toMatch(/Could not play/);
  unmount();
  expect(revoke.mock.calls).toEqual([['blob:first'], ['blob:second'], ['blob:download']]);
});

it('rejects URLs and streaming playlists', () => {
  const { rerender, container } = render(<FilePreview content="https://example.invalid/file.mp4" mimeType="video/mp4" />);
  expect(screen.getByRole('alert').textContent).toMatch(/Blob/);
  rerender(<FilePreview content={new Blob(['playlist'], { type: 'application/vnd.apple.mpegurl' })} />);
  expect(screen.getByRole('status').textContent).toMatch(/not supported/i);
  expect(container.querySelector('audio, video')).toBeNull();
});
