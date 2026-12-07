import { useSyncExternalStore } from 'react';

export type FilePreviewTheme = 'light' | 'dark' | 'system';
export type ResolvedTheme = Exclude<FilePreviewTheme, 'system'>;
const query = '(prefers-color-scheme: dark)';

function subscribe(onChange: () => void) {
  const media = globalThis.matchMedia?.(query);
  media?.addEventListener('change', onChange);
  return () => media?.removeEventListener('change', onChange);
}

const readPreference = () => globalThis.matchMedia?.(query).matches ?? false;
const readServerPreference = () => false;

export function usePreviewTheme(theme: FilePreviewTheme): ResolvedTheme {
  const dark = useSyncExternalStore(subscribe, readPreference, readServerPreference);
  return theme === 'system' ? (dark ? 'dark' : 'light') : theme;
}

export const themeColors = {
  light: { color: '#24292f', backgroundColor: '#ffffff' },
  dark: { color: '#e6edf3', backgroundColor: '#1e1e1e' },
};
