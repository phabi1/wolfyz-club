import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { provideTestDefaults } from '../../../../testing/test-providers';
import { resolveWidgetUrl } from './widget-url';

describe('resolveWidgetUrl', () => {
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTestDefaults()] });
    router = TestBed.inject(Router);
  });

  it('resolves a page of the club with the parameters of the page and its query string', () => {
    const link = resolveWidgetUrl(
      '/membership/campaign/{campaign_id}/requests?filters=status:paid',
      { campaign_id: 3 },
      router,
    );
    expect(link && 'internal' in link && router.serializeUrl(link.internal)).toBe(
      '/membership/campaign/3/requests?filters=status:paid',
    );
  });

  it('keeps an http(s) address', () => {
    expect(resolveWidgetUrl('https://example.org', {}, router)).toEqual({
      external: 'https://example.org',
    });
  });

  it('refuses any other url', () => {
    for (const url of [
      '',
      null,
      undefined,
      'javascript:alert(1)',
      '//evil.example',
      'relative/path',
    ]) {
      expect(resolveWidgetUrl(url, {}, router)).toBeNull();
    }
  });
});
