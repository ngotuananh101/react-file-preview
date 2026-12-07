import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ImageViewport } from '../src/previews/image/ImageViewport';

afterEach(cleanup);

it('rotates in quarter turns and resets zoom and rotation to fit', () => {
  render(<ImageViewport url="blob:example" alt="Sample" onError={() => {}} />);
  const image = screen.getByRole<HTMLImageElement>('img', { name: 'Sample' });
  const zoom = screen.getByLabelText('Zoom level');
  fireEvent.click(screen.getByRole('button', { name: 'Rotate right' }));
  expect(image.style.transform).toContain('rotate(90deg)');
  fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
  expect(zoom.textContent).toBe('125%');
  fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
  expect(zoom.textContent).toBe('100%');
  fireEvent.click(screen.getByRole('button', { name: 'Rotate left' }));
  expect(image.style.transform).toContain('rotate(0deg)');
  fireEvent.click(screen.getByRole('button', { name: 'Rotate right' }));
  fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
  fireEvent.click(screen.getByRole('button', { name: 'Reset to fit' }));
  expect(zoom.textContent).toBe('100%');
  expect(image.style.transform).toContain('rotate(0deg)');
});
