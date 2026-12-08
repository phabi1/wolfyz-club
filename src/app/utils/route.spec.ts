import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { injectSectionUrl } from './route';

describe('injectSectionUrl', () => {
  const section = (params: Record<string, string>[]) => {
    const pathFromRoot = params.map((p) => ({ paramMap: convertToParamMap(p) }));
    TestBed.configureTestingModule({
      providers: [{ provide: ActivatedRoute, useValue: { snapshot: { pathFromRoot } } }],
    });
    return TestBed.runInInjectionContext(() => injectSectionUrl());
  };

  it('puts the section under the campaign of the route', () => {
    expect(section([{}, { campaignId: '7' }, {}])('/event/events')).toBe(
      '/membership/campaign/7/event/events',
    );
  });

  it('keeps the section at the root outside a campaign', () => {
    expect(section([{}, {}])('/users')).toBe('/users');
  });
});
