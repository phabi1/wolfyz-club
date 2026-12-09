import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideTestDefaults } from '../../../../../testing/test-providers';
import { DASHBOARD_SOURCE_PARAMS } from '../../../ui/dashboard/widget-registry';
import { CallToAction } from './call-to-action';

describe('CallToAction', () => {
  let fixture: ComponentFixture<CallToAction>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CallToAction],
      providers: [
        provideTestDefaults(),
        { provide: DASHBOARD_SOURCE_PARAMS, useValue: { campaign_id: 3 } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(CallToAction);
  });

  function render(url: string, icon?: string): HTMLElement {
    fixture.componentRef.setInput('label', 'Voir les demandes');
    fixture.componentRef.setInput('url', url);
    if (icon) {
      fixture.componentRef.setInput('icon', icon);
    }
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('links to a page of the club, with the parameters of the page', () => {
    const element = render('/membership/campaign/{campaign_id}/requests', 'assignment');
    const link = element.querySelector('a.cta') as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBe('/membership/campaign/3/requests');
    expect(link.getAttribute('target')).toBeNull();
    expect(element.textContent).toContain('Voir les demandes');
    expect(element.textContent).toContain('assignment');
  });

  it('keeps the query string of a page of the club', () => {
    const link = render(
      '/membership/campaign/{campaign_id}/requests?filters=status:paid',
    ).querySelector('a.cta') as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBe('/membership/campaign/3/requests?filters=status:paid');
    expect(link.textContent).toContain('chevron_right');
  });

  it('opens an http(s) address in a new tab', () => {
    const link = render('https://example.org/page').querySelector('a.cta') as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBe('https://example.org/page');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(link.textContent).toContain('open_in_new');
  });

  it('shows no link for another url', () => {
    for (const url of ['javascript:alert(1)', '//evil.example', 'relative/path']) {
      expect(render(url).querySelector('a')).toBeNull();
    }
    expect(fixture.nativeElement.querySelector('.cta.disabled')).toBeTruthy();
  });
});
