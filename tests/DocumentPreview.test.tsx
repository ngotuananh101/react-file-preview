import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { zipSync, strToU8 } from 'fflate';
import { afterEach, expect, it, vi } from 'vitest';
import { FilePreview } from '../src';
import { DOCUMENT_TYPES } from '../src/previews/document/DocumentPreview';

vi.mock('office-viewer', () => ({ createOfficeViewer: vi.fn(), Word: class {}, Excel: class {
  async loadExcel() {}
  async render(root: HTMLElement, options?: { locale: string }) { root.textContent = options?.locale ?? 'zh-CN'; }
  destroy() {}
} }));

afterEach(cleanup);

it.each([[undefined, 'en-US'], ['en-US', 'en-US'], ['zh-CN', 'zh-CN'], ['vi-VN', 'en-US']])('renders Excel locale %s as %s', async (locale, expected) => {
  const type = Object.keys(DOCUMENT_TYPES).find(type => type.endsWith('spreadsheetml.sheet'))!;
  const blob = new Blob([], { type });
  Object.defineProperty(blob, 'arrayBuffer', { value: async () => zipSync({ 'xl/workbook.xml': strToU8('<workbook/>') }).buffer });
  const { rerender } = render(<FilePreview content={blob} {...{ locale }} />);
  const frame = screen.getByTitle<HTMLIFrameElement>('XLSX preview');
  const doc = document.implementation.createHTMLDocument();
  Object.defineProperty(frame, 'contentDocument', { value: doc });
  const create = doc.createElement.bind(doc);
  vi.spyOn(doc, 'createElement').mockImplementation((tag: string) => {
    const element = create(tag);
    Object.defineProperties(element, { clientWidth: { value: 800 }, clientHeight: { value: 448 } });
    return element;
  });
  fireEvent.load(frame);
  await waitFor(() => expect(doc.body.lastElementChild?.textContent).toBe(expected));
  const next = expected === 'en-US' ? 'zh-CN' : 'en-US';
  rerender(<FilePreview content={blob} {...{ locale: next }} />);
  await waitFor(() => expect(doc.body.lastElementChild?.textContent).toBe(next));
});

it.each(Object.keys(DOCUMENT_TYPES))('does not accept a URL for %s', mimeType => {
  render(<FilePreview mimeType={mimeType} content="https://example.invalid/document" />);
  expect(screen.getByRole('alert').textContent).toMatch(/requires a Blob/);
});

it.each(Object.entries(DOCUMENT_TYPES).filter(([, kind]) => kind !== 'pdf'))('rejects external relationships in %s', async (type) => {
  const bytes = zipSync({ '_rels/.rels': strToU8('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="https://example.invalid/file" TargetMode="External" /></Relationships>') });
  const blob = new Blob([], { type });
  Object.defineProperty(blob, 'arrayBuffer', { value: vi.fn(async () => bytes.buffer) });
  render(<FilePreview content={blob} />);
  expect((await screen.findByRole('alert')).textContent).toMatch(/Could not open/);
});
