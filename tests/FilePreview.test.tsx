import { StrictMode } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FilePreview } from '../src';

const create = vi.fn();
const revoke = vi.fn();
beforeEach(() => {
  let id = 0;
  create.mockReset().mockImplementation(() => `blob:preview-${++id}`);
  revoke.mockReset();
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL = create;
    static revokeObjectURL = revoke;
  });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it.each(['image/png', 'image/jpeg', 'image/gif', 'image/webp'])('renders %s using Blob MIME', (type) => {
  const content = new File(['bytes'], 'misleading.txt', { type });
  render(<FilePreview content={content} alt="Ảnh bài viết" className="card" />);
  const img = screen.getByRole('img', { name: 'Ảnh bài viết' });
  expect(img.getAttribute('src')).toBe('blob:preview-1');
  expect(img.className).toBe('card');
  expect(create).toHaveBeenCalledWith(content);
});

it.each(['application/zip', 'application/msword', ''])('does not render unsupported MIME %j', (type) => {
  const { container } = render(<FilePreview content={new Blob(['hidden'], { type })} />);
  expect(screen.getByRole('status').textContent).toMatch(/not supported/i);
  expect(container.querySelector('img, pre')).toBeNull();
  expect(screen.getByRole('link', { name: 'Download' }).getAttribute('href')).toBe('blob:preview-1');
});

it.each(['application/json', 'application/ld+json', 'application/xml', 'application/rss+xml', 'application/yaml', 'application/javascript'])('displays %s without a rendered preview', (mimeType) => {
  const content = '  <em>literal</em>\n';
  const { container } = render(<FilePreview content={content} mimeType={mimeType} />);
  expect(container.querySelector('pre')?.textContent).toBe(content);
  expect(container.querySelector('img, iframe')).toBeNull();
});

it('renders SVG source and a local image, revoking URLs after replacement and unmount', async () => {
  const content = '<svg xmlns="http://www.w3.org/2000/svg"><circle r="4"/></svg>';
  const { container, rerender, unmount } = render(<FilePreview content={content} mimeType="image/svg+xml" alt="SVG sample" />);
  expect(container.querySelector('pre')?.textContent).toBe(content);
  expect(container.querySelector('svg, iframe, object, embed')).toBeNull();
  expect(screen.getByRole('img', { name: 'SVG sample' }).getAttribute('src')).toBe('blob:preview-1');
  expect(create.mock.calls[0][0].type).toBe('image/svg+xml');
  expect(screen.getByRole('separator')).toBeTruthy();
  rerender(<FilePreview content={new Blob([content.replace('4', '8')], { type: 'image/svg+xml' })} alt="SVG sample" />);
  const replacement = await screen.findByRole('img', { name: 'SVG sample' });
  expect(replacement.getAttribute('src')).toBe('blob:preview-2');
  expect(revoke.mock.calls).toEqual([['blob:preview-1']]);
  unmount();
  expect(revoke.mock.calls).toEqual([['blob:preview-1'], ['blob:preview-2']]);
});

it('preserves HTML, Markdown and whitespace as literal text', () => {
  const content = '\n  <strong>hello</strong>\n\t# Markdown\n';
  const { container } = render(<FilePreview content={content} mimeType="text/plain" />);
  const pre = container.querySelector('pre')!;
  expect(pre.textContent).toBe(content);
  expect(pre.childElementCount).toBe(0);
  expect(pre.style.whiteSpace).toBe('pre-wrap');
});

it('reads a UTF-8 text Blob using explicit MIME when Blob MIME is empty', async () => {
  render(<FilePreview content={new Blob(['Xin chào'])} mimeType="text/plain" />);
  expect((await screen.findByText('Xin chào')).tagName).toBe('PRE');
});

it('ignores a stale Blob read after replacement', async () => {
  const { rerender } = render(<FilePreview content={new Blob(['old'], { type: 'text/plain' })} />);
  rerender(<FilePreview content={new Blob(['new'], { type: 'text/plain' })} />);
  await screen.findByText('new');
  expect(screen.queryByText('old')).toBeNull();
});

it('revokes each image URL after replacement and unmount', () => {
  const first = new Blob([], { type: 'image/png' });
  const second = new Blob([], { type: 'image/png' });
  const { rerender, unmount } = render(<FilePreview content={first} />);
  rerender(<FilePreview content={second} />);
  expect(revoke.mock.calls).toEqual([['blob:preview-1']]);
  expect(screen.getByRole('img').getAttribute('src')).toBe('blob:preview-2');
  unmount();
  expect(revoke.mock.calls).toEqual([['blob:preview-1'], ['blob:preview-2']]);
});

it('releases all allocated URLs under StrictMode', () => {
  const { unmount } = render(<StrictMode><FilePreview content={new Blob([], { type: 'image/png' })} /></StrictMode>);
  unmount();
  expect(revoke.mock.calls.flat()).toEqual(create.mock.results.map(({ value }) => value));
});

it('rejects an explicit MIME mismatch', () => {
  render(<FilePreview content={new Blob(['hidden'], { type: 'image/png' })} mimeType="text/plain" />);
  expect(screen.getByRole('alert').textContent).toMatch(/does not match/i);
  expect(screen.getByRole('link', { name: 'Download' }).getAttribute('href')).toBe('blob:preview-1');
  expect(screen.queryByText('hidden')).toBeNull();
});

it('rejects an image MIME for a string instead of using it as a URL', () => {
  render(<FilePreview content="https://example.invalid/asset.png" mimeType="image/png" />);
  expect(screen.getByRole('alert').textContent).toMatch(/Blob/);
  expect(screen.queryByRole('img')).toBeNull();
});

it('reports a browser image decoding failure', () => {
  render(<FilePreview content={new Blob([], { type: 'image/png' })} />);
  fireEvent.error(screen.getByRole('img'));
  expect(screen.getByRole('alert').textContent).toMatch(/image/i);
});
