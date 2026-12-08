import { TestBed } from '@angular/core/testing';
import { NavigationEnd, Router } from '@angular/router';
import { SwUpdate, type VersionEvent } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { AppUpdateService } from './app-update.service';

describe('AppUpdateService', () => {
  let versionUpdates: Subject<VersionEvent>;
  let unrecoverable: Subject<unknown>;
  let routerEvents: Subject<unknown>;
  let service: AppUpdateService;
  let reloads: number;

  const setup = (isEnabled: boolean) => {
    versionUpdates = new Subject();
    unrecoverable = new Subject();
    routerEvents = new Subject();
    TestBed.configureTestingModule({
      providers: [
        { provide: SwUpdate, useValue: { isEnabled, versionUpdates, unrecoverable } },
        { provide: Router, useValue: { events: routerEvents } },
      ],
    });
    service = TestBed.inject(AppUpdateService);
    reloads = 0;
    service.reload = () => reloads++;
    service.init();
  };

  const navigate = () => routerEvents.next(new NavigationEnd(1, '/a', '/a'));

  it('reloads after the next navigation once a new version is ready', () => {
    setup(true);
    navigate();
    expect(reloads).toBe(0);

    versionUpdates.next({ type: 'VERSION_READY' } as VersionEvent);
    expect(reloads).toBe(0);
    navigate();
    expect(reloads).toBe(1);
  });

  it('reloads at once when the cache is broken', () => {
    setup(true);
    unrecoverable.next({ reason: 'broken' });
    expect(reloads).toBe(1);
  });

  it('does nothing without a service worker', () => {
    setup(false);
    versionUpdates.next({ type: 'VERSION_READY' } as VersionEvent);
    navigate();
    expect(reloads).toBe(0);
  });
});
