import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideTestDefaults } from '../../../../../testing/test-providers';
import { DASHBOARD_SOURCE_PARAMS } from '../../../ui/dashboard/widget-registry';
import { Total } from './total';

describe('Total', () => {
  let fixture: ComponentFixture<Total>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Total],
      providers: [
        provideTestDefaults(),
        { provide: DASHBOARD_SOURCE_PARAMS, useValue: { campaign_id: 3 } },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function create(inputs: Record<string, unknown> = {}): HTMLElement {
    fixture = TestBed.createComponent(Total);
    fixture.componentRef.setInput('source', 'total-lessons');
    fixture.componentRef.setInput('title', 'Total des cours');
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('shows the count of its source for the campaign of the page', async () => {
    const element = create();
    expect(fixture.componentInstance.loading()).toBe(true);
    http
      .expectOne('http://api.test/dashboards/sources/total-lessons?campaign_id=3')
      .flush({ data: { value: 12 } });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.loading()).toBe(false);
    expect(fixture.componentInstance.value()).toBe(12);
    expect(element.textContent).toContain('Total des cours');
    expect(element.querySelector('a')).toBeNull();
  });

  it('sends its filters to the source, without changing the parameters of the page', () => {
    create({ source: 'total-requests', filters: { status: 'paid', campaign_id: 99 } });
    const request = http.expectOne(
      (req) => req.url === 'http://api.test/dashboards/sources/total-requests',
    );
    expect(request.request.params.get('status')).toBe('paid');
    expect(request.request.params.get('campaign_id')).toBe('3');
    request.flush({ data: { value: 4 } });
  });

  it('links to a page of the club', () => {
    const element = create({
      url: '/membership/campaign/{campaign_id}/requests?filters=status:paid',
    });
    http.expectOne(() => true).flush({ data: { value: 4 } });
    fixture.detectChanges();
    const link = element.querySelector('a.total-link') as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBe('/membership/campaign/3/requests?filters=status:paid');
    expect(link.getAttribute('target')).toBeNull();
  });

  it('stops loading on error', () => {
    create();
    http
      .expectOne('http://api.test/dashboards/sources/total-lessons?campaign_id=3')
      .flush({ message: 'Forbidden' }, { status: 403, statusText: 'Forbidden' });
    expect(fixture.componentInstance.loading()).toBe(false);
  });
});
