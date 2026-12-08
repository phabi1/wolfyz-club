import { Injectable, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { filter } from 'rxjs';

/**
 * Puts a new deployment of the club in use. The service worker serves the
 * cached version and downloads the new one in the background; once it is
 * ready, the page is reloaded after the next navigation, when no form is being
 * filled in. A broken cache (unrecoverable state) reloads at once.
 */
@Injectable({
  providedIn: 'root',
})
export class AppUpdateService {
  private readonly updates = inject(SwUpdate, { optional: true });
  private readonly router = inject(Router);

  private updateReady = false;

  init(): void {
    if (!this.updates?.isEnabled) {
      return;
    }
    this.updates.versionUpdates
      .pipe(filter((event) => event.type === 'VERSION_READY'))
      .subscribe(() => (this.updateReady = true));
    this.updates.unrecoverable.subscribe(() => this.reload());
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
      if (this.updateReady) {
        this.reload();
      }
    });
  }

  /** Full page reload (replaced in the tests). */
  reload(): void {
    document.location.reload();
  }
}
