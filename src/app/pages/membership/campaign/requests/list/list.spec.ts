import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { List } from './list';
import { provideTestDefaults } from '../../../../../../testing/test-providers';

describe('List', () => {
  let component: List;
  let fixture: ComponentFixture<List>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [List],
      providers: [provideTestDefaults()],
    }).compileComponents();

    fixture = TestBed.createComponent(List);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

describe('List from a link with filters (e.g. a dashboard total)', () => {
  it('loads the requests filtered as the url says', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideTestDefaults(),
        provideRouter([{ path: 'membership/campaign/:campaignId/requests', component: List }]),
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/membership/campaign/3/requests?filters=status:paid', List);

    const request = http.expectOne(
      (req) => req.url === 'http://api.test/membership/campaigns/3/requests',
    );
    expect(request.request.params.get('filters')).toBe('status:eq:paid');
    request.flush({ items: [], total: 0 });
    expect(TestBed.inject(Router).url).toContain('filters=status:paid');
  });
});
