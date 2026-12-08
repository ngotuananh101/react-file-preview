import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { FilePreview, FilePreviewOption } from '../src';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('prioritizes explicit options and inherits omitted legacy values', () => {
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL = () => 'blob:download';
    static revokeObjectURL = () => {};
  });
  const file = new File(['bytes'], 'original.zip', { type: 'application/zip' });
  const legacy = { showErrorDetails: true, downloadFileName: 'legacy.zip' };
  const { rerender } = render(<FilePreview content={file} {...legacy} option={new FilePreviewOption({ showErrorDetails: false })} />);
  expect(screen.queryByText('MIME type: application/zip')).toBeNull();
  expect(screen.getByRole('link').getAttribute('download')).toBe('legacy.zip');
  rerender(<FilePreview content={file} {...legacy} option={new FilePreviewOption({ showErrorDetails: true, downloadFileName: 'option.zip' })} />);
  expect(screen.getByText('MIME type: application/zip')).toBeTruthy();
  expect(screen.getByRole('link').getAttribute('download')).toBe('option.zip');
});
