export interface FilePreviewOptionSettings {
  allowOfficeLinks?: boolean;
  showErrorDetails?: boolean;
  downloadFileName?: string;
}

export class FilePreviewOption implements FilePreviewOptionSettings {
  readonly allowOfficeLinks?: boolean;
  readonly showErrorDetails?: boolean;
  readonly downloadFileName?: string;

  constructor(settings: FilePreviewOptionSettings = {}) {
    this.allowOfficeLinks = settings.allowOfficeLinks;
    this.showErrorDetails = settings.showErrorDetails;
    this.downloadFileName = settings.downloadFileName;
  }
}
