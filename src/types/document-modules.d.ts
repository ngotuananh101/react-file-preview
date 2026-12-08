declare module 'office-viewer' {
  export function createOfficeViewer(data: ArrayBuffer, options: object, name: string, parser: { load(data: ArrayBuffer): void }): Promise<unknown>;
  export class Word {
    constructor(data: ArrayBuffer, options?: { enableVar?: boolean; page?: boolean });
    render(root: HTMLElement): Promise<void>;
    destroy(): void;
  }
  export class Excel {
    constructor(data: ArrayBuffer, name?: string);
    loadExcel(): Promise<void>;
    render(root: HTMLElement, options?: { locale?: string; editable?: boolean }): Promise<void>;
    destroy(): void;
  }
}
declare module 'pdfjs-dist/build/pdf.worker.min.mjs?url' {
  const url: string;
  export default url;
}

declare module 'office-viewer/lib/package/ZipPackageParser' {
  export default class ZipPackageParser { load(data: ArrayBuffer): void; }
}
