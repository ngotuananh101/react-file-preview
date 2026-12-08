import { createContext, type CSSProperties } from 'react';

export interface AppearanceSettings {
  background?: string;
  foreground?: string;
  source?: { background?: string; color?: string; height?: string; fontSize?: number; fontFamily?: string; wordWrap?: 'on' | 'off'; lineNumbers?: 'on' | 'off'; monacoTheme?: string };
  preview?: { background?: string; color?: string; height?: string; padding?: number };
  divider?: { background?: string; color?: string; width?: number };
  fallback?: { align?: 'start' | 'center' | 'end'; style?: CSSProperties };
  download?: { label?: string; style?: CSSProperties };
  controls?: { background?: string; color?: string };
}

export interface AppearanceOptions {
  common?: AppearanceSettings;
  light?: AppearanceSettings;
  dark?: AppearanceSettings;
}

export class FilePreviewAppearance {
  #options: AppearanceOptions;

  constructor(options: AppearanceOptions = {}) {
    this.#options = {
      common: FilePreviewAppearance.merge({}, options.common),
      light: FilePreviewAppearance.merge({}, options.light),
      dark: FilePreviewAppearance.merge({}, options.dark),
    };
  }

  resolve(theme: 'light' | 'dark'): AppearanceSettings {
    return FilePreviewAppearance.merge(this.#options.common, this.#options[theme]);
  }

  private static merge(common: AppearanceSettings = {}, theme: AppearanceSettings = {}): AppearanceSettings {
    return {
      ...common, ...theme,
      source: { ...common.source, ...theme.source },
      preview: { ...common.preview, ...theme.preview },
      divider: { ...common.divider, ...theme.divider },
      fallback: { ...common.fallback, ...theme.fallback, style: { ...common.fallback?.style, ...theme.fallback?.style } },
      download: { ...common.download, ...theme.download, style: { ...common.download?.style, ...theme.download?.style } },
      controls: { ...common.controls, ...theme.controls },
    };
  }
}

export const AppearanceContext = createContext<AppearanceSettings>({});
