import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { FilePreview } from '../src';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('follows system changes and honors an explicit override in the preview frame', () => {
  const media = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('matchMedia', () => media);
  const { container, rerender } = render(<FilePreview mimeType="text/html" content="<h1>Test</h1>" />);
  const frame = screen.getByTitle('Preview') as HTMLIFrameElement;
  expect(container.firstElementChild?.getAttribute('data-file-preview-theme')).toBe('light');
  act(() => { media.matches = true; media.dispatchEvent(new Event('change')); });
  expect(container.firstElementChild?.getAttribute('data-file-preview-theme')).toBe('dark');
  expect(frame.srcdoc).toContain('background-color:#1e1e1e');
  rerender(<FilePreview mimeType="text/html" content="<h1>Test</h1>" theme="light" />);
  expect(frame.srcdoc).toContain('background-color:#ffffff');
});
