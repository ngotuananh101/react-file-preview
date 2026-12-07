import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { FilePreview, FilePreviewAppearance } from '../src';

afterEach(cleanup);

it('merges the selected theme and applies custom styles inside the markup preview', () => {
  const appearance = new FilePreviewAppearance({
    common: { background: 'transparent', preview: { padding: 8, height: '28rem' }, divider: { width: 20 } },
    dark: { preview: { background: '#101010' } },
  });
  const { container, rerender } = render(<FilePreview content="# Example" mimeType="text/markdown" theme="dark" appearance={appearance} />);
  const frame = screen.getByTitle('Preview');
  expect(frame.getAttribute('srcdoc')).toContain('padding:8px');
  expect(frame.getAttribute('srcdoc')).toContain('background-color:#101010');
  expect(container.querySelector<HTMLElement>('.fp-markup-grid')?.style.getPropertyValue('--fp-divider-width')).toBe('20px');
  rerender(<FilePreview content="# Example" mimeType="text/markdown" theme="light" appearance={appearance} />);
  expect(frame.getAttribute('srcdoc')).toContain('background-color:transparent');
});
