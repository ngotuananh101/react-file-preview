import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { FilePreview } from '../src';

afterEach(cleanup);

it('preserves source and isolates HTML without active content or network attributes', () => {
  const source = '<h1>Hello</h1><script>alert(1)</script><img src="https://example.test/x"><form action="https://example.test/"><button>Send</button></form><a href="https://example.test/a" onclick="alert(1)">Link</a><meta http-equiv="refresh" content="0;url=https://example.test/"><style>@import "https://example.test/";</style>';
  const { container } = render(<FilePreview content={source} mimeType="text/html" />);
  expect(container.querySelector('pre')?.textContent).toBe(source);
  const frame = screen.getByTitle('Preview') as HTMLIFrameElement;
  expect(frame.getAttribute('sandbox')).toBe('');
  expect(frame.srcdoc).toContain('<h1>Hello</h1>');
  expect(frame.srcdoc).toContain("default-src 'none'");
  expect(frame.srcdoc).not.toMatch(/example\.test|<script|<form|onclick|http-equiv="refresh"/);
});

it('renders Markdown from a Blob without interpreting embedded HTML', async () => {
  const source = '# Hello\n\n**Bold**\n\n<div>raw</div>';
  render(<FilePreview content={new Blob([source], { type: 'text/markdown' })} />);
  const frame = await screen.findByTitle('Preview') as HTMLIFrameElement;
  expect(frame.srcdoc).toContain('<h1>Hello</h1>');
  expect(frame.srcdoc).toContain('<strong>Bold</strong>');
  expect(frame.srcdoc).not.toContain('<div>raw</div>');
});

it('allows configuring the initial split and resizing with the keyboard', () => {
  render(<FilePreview content="# Hi" mimeType="text/markdown" initialSourceWidthPercent={35} />);
  const separator = screen.getByRole('separator');
  expect(separator.getAttribute('aria-valuenow')).toBe('35');
  fireEvent.keyDown(separator, { key: 'ArrowRight' });
  expect(separator.getAttribute('aria-valuenow')).toBe('40');
  fireEvent.keyDown(separator, { key: 'End' });
  expect(separator.getAttribute('aria-valuenow')).toBe('80');
});
