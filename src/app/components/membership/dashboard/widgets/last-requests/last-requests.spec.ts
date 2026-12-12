import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LastRequests } from './last-requests';
import { provideTestDefaults } from '../../../../../../testing/test-providers';
import { DASHBOARD_SOURCE_PARAMS } from '../../../../ui/dashboard/widget-registry';

describe('LastRequests', () => {
  let fixture: ComponentFixture<LastRequests>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LastRequests],
      providers: [provideTestDefaults(), { provide: DASHBOARD_SOURCE_PARAMS, useValue: { campaign_id: 3 } }],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(LastRequests);
    fixture.componentRef.setInput('source', 'latest-requests');
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('lists the requests of its source, with their dates', async () => {
    http.expectOne('http://api.test/dashboards/sources/latest-requests?campaign_id=3').flush({
      data: {
        items: [
          { id: 9, firstname: 'Alex', lastname: 'Martin', status: 'paid', updated_at: 1765000000 },
          { id: 4, firstname: 'Sam', lastname: 'Durand', status: 'pending', updated_at: null },
        ],
      },
    });
    await fixture.whenStable();
    fixture.detectChanges();

    const items = fixture.componentInstance.items();
    expect(items.map((item) => item.id)).toEqual([9, 4]);
    expect(items[0].updated_at).toEqual(new Date(1765000000 * 1000));
    expect(items[1].updated_at).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Alex Martin');
  });
});
