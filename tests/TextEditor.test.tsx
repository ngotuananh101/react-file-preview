import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { FilePreview } from '../src';

const api = vi.hoisted(() => {
  const model = { setValue: vi.fn(), dispose: vi.fn() };
  const editor = { dispose: vi.fn() };
  return { model, editor, createModel: vi.fn(() => model), create: vi.fn(() => editor), setModelLanguage: vi.fn(), setTheme: vi.fn() };
});
vi.mock('monaco-editor/esm/vs/editor/editor.api.js', () => ({ editor: api }));
vi.mock('monaco-editor/esm/vs/basic-languages/monaco.contribution.js', () => ({}));
afterEach(cleanup);

it('passes arbitrary text MIME content to a read-only Monaco model and disposes it', async () => {
  const { rerender, unmount } = render(<FilePreview content={new Blob(['  hello\nworld'], { type: 'text/x-custom' })} />);
  await waitFor(() => expect(api.model.setValue).toHaveBeenCalledWith('  hello\nworld'));
  expect(api.create).toHaveBeenCalledWith(expect.any(HTMLElement), expect.objectContaining({ readOnly: true, domReadOnly: true, links: false }));
  expect(api.setModelLanguage).toHaveBeenLastCalledWith(api.model, 'plaintext');
  rerender(<FilePreview content="body {}" mimeType="text/css; charset=utf-8" />);
  await waitFor(() => expect(api.setModelLanguage).toHaveBeenLastCalledWith(api.model, 'css'));
  unmount();
  expect(api.model.dispose).toHaveBeenCalled();
  expect(api.editor.dispose).toHaveBeenCalled();
});
