import { Router, UrlTree } from '@angular/router';

/** Where a widget leads: a page of the club, or an http(s) address (new tab) */
export type WidgetLink = { internal: UrlTree } | { external: string };

/**
 * The link of a widget from the url of its settings: a path of the club
 * ("/membership/...", query string included) or an http(s) address;
 * "{campaign_id}" and the other parameters of the page (DASHBOARD_SOURCE_PARAMS)
 * are replaced. Null for an empty (or cleared: null) or any other url.
 */
export function resolveWidgetUrl(
  url: string | null | undefined,
  params: Record<string, string | number>,
  router: Router,
): WidgetLink | null {
  const href = (url ?? '').replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? encodeURIComponent(String(params[name])) : match,
  );
  if (/^\/(?!\/)/.test(href)) {
    return { internal: router.parseUrl(href) };
  }
  if (/^https?:\/\//i.test(href)) {
    return { external: href };
  }
  return null;
}
