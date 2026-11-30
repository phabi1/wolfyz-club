import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ConfigService } from '../../../services/config.service';

/**
 * Link to a file: either a full URL (former files stored by HelloAsso), or
 * the key of a file on the files service (private bucket), opened through a
 * presigned URL asked to the API on click.
 */
@Component({
  selector: 'app-ui-file-preview',
  imports: [MatIconModule],
  templateUrl: './file-preview.html',
  styleUrl: './file-preview.css',
})
export class FilePreview {
  private readonly httpClient = inject(HttpClient);
  private readonly configService = inject(ConfigService);

  file = input.required<string>();
  /** API route giving the presigned URL of a file key ({file} → {url}) */
  downloadUrl = input<string>('/membership/file/download');

  /** Full URL: opened as is; otherwise a key of the files service */
  isExternal = computed(() => /^https?:\/\//i.test(this.file()));

  filetype = computed(() => {
    const extension = this.extension();
    if (this.isImage(extension)) {
      return 'image';
    } else if (this.isPdf(extension)) {
      return 'pdf';
    }
    return 'file';
  });

  filename = computed(() => {
    const file = this.file();
    return file.substring(file.lastIndexOf('/') + 1);
  });

  url = computed(() => (this.isExternal() ? this.file() : null));

  preview(event: Event): void {
    if (this.isExternal()) {
      return;
    }
    event.preventDefault();

    // Opened now (in the click) so that the browser does not block it, then
    // sent to the presigned URL once the API answers
    const target = window.open('', '_blank');
    this.httpClient
      .post<{ url?: string }>(this.configService.get('api.endpoint') + this.downloadUrl(), {
        file: this.file(),
      })
      .subscribe({
        next: (res) => {
          if (res?.url && target) {
            target.location.href = res.url;
          } else {
            target?.close();
          }
        },
        error: () => target?.close(),
      });
  }

  private extension(): string {
    const name = this.filename();
    const dot = name.lastIndexOf('.');
    return dot === -1 ? '' : name.substring(dot + 1).toLowerCase();
  }

  private isImage(extension: string): boolean {
    return ['jpg', 'jpeg', 'gif', 'png', 'avif', 'heic', 'webp'].includes(extension);
  }

  private isPdf(extension: string): boolean {
    return extension === 'pdf';
  }
}
