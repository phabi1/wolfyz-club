import { inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { distinctUntilChanged, filter, map, type Observable } from 'rxjs';

/** Current campaign id from the route (`membership/campaign/:campaignId`) */
export function campaignId$(route: ActivatedRoute): Observable<number> {
  return route.params.pipe(
    map((params) => +(params['campaignId'] || 0)),
    filter((id) => id > 0),
    distinctUntilChanged(),
  );
}

export function campaignIdSnapshot(route: ActivatedRoute): number {
  return +(route.snapshot.params['campaignId'] || 0);
}

/**
 * Builds the URLs of the sections of the club (events, billing, users,
 * roles): under the campaign of the route when there is one (for its
 * sidebar), else at the root. Call in an injection context.
 *
 *   readonly section = injectSectionUrl();
 *   this.router.navigate([this.section('/event/events'), id]);
 */
export function injectSectionUrl(): (path: string) => string {
  const route = inject(ActivatedRoute);
  return (path) => {
    const campaignId = (route.snapshot?.pathFromRoot ?? [])
      .map((snapshot) => snapshot.paramMap.get('campaignId'))
      .find((id) => !!id);
    return campaignId ? `/membership/campaign/${campaignId}${path}` : path;
  };
}
