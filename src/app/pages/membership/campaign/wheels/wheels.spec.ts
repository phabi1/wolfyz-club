import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../../services/auth.service';
import { ConfigService } from '../../../../services/config.service';
import { ConfirmDialogService } from '../../../../services/ui/confirm-dialog.service';
import { Wheels } from './wheels';

// The responses of the API, as it gives them (fictitious members)
const wheels = [
  { id: 1, title: 'Jaune', color: '#FFFF00', parent_id: 0 },
  { id: 2, title: 'Verte', color: '#00FF00', parent_id: 1 },
  { id: 3, title: 'Bleue', color: '#0000FF', parent_id: 2 },
];
const progress = [
  { member_id: 10, firstname: 'Alice', lastname: 'Martin', assignments: [] },
  {
    member_id: 11,
    firstname: 'Bruno',
    lastname: 'Petit',
    assignments: [{ id: 5, wheel_id: 1, assigned_at: 1715990400 }],
  },
];
const campaign = { id: 2, title: '2026-2027', start_date: 1789516800, end_date: 1814572800 };

describe('Wheels page', () => {
  it('moves a checked member to the group of their next wheel once saved', async () => {
    TestBed.configureTestingModule({
      imports: [Wheels],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ConfigService, useValue: { get: () => '/api' } },
        {
          provide: ActivatedRoute,
          useValue: { params: of({ campaignId: '2' }), snapshot: { params: { campaignId: '2' } } },
        },
        { provide: AuthService, useValue: { hasPermission: () => true } },
        { provide: ConfirmDialogService, useValue: { confirm: () => of(true) } },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(Wheels);
    const element: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();

    http.expectOne('/api/membership/wheels').flush({ items: wheels, total: wheels.length });
    http.expectOne('/api/membership/campaigns/2/wheel-progress').flush({ items: progress });
    http.expectOne('/api/membership/campaigns/2').flush(campaign);
    await fixture.whenStable();

    const groups = () =>
      Array.from(element.querySelectorAll('.column')).map((column) => ({
        title: column.querySelector('.column-title')?.textContent?.trim(),
        members: Array.from(column.querySelectorAll('.row')).map((row) => row.textContent?.trim()),
      }));
    expect(groups().map((g) => g.title)).toEqual(['Jaune', 'Verte']);

    // Alice (no wheel) in "Jaune": check and save
    element.querySelector<HTMLInputElement>('.column input[type="checkbox"]')!.click();
    await fixture.whenStable();
    element.querySelector<HTMLButtonElement>('.toolbar-actions button[mat-flat-button], .toolbar button[mat-flat-button]')!.click();
    await fixture.whenStable();

    const request = http.expectOne('/api/membership/wheels-assignments/bulk');
    expect(request.request.body).toEqual([
      expect.objectContaining({ member_id: 10, wheel_id: 1 }),
    ]);
    request.flush([
      {
        id: 22,
        member_id: 10,
        wheel_id: 1,
        assigned_at: 1797379200,
        member: { id: 10, firstname: 'Alice', lastname: 'Martin' },
        wheel: { id: 1, title: 'Jaune', color: '#FFFF00', parent_id: 0, parent_path: '/' },
      },
    ]);
    // The progress read again, as the API stored it
    http.expectOne('/api/membership/campaigns/2/wheel-progress').flush({
      items: [
        { ...progress[0], assignments: [{ id: 22, wheel_id: 1, assigned_at: 1797379200 }] },
        progress[1],
      ],
    });
    await fixture.whenStable();

    expect(groups().map((g) => g.title)).toEqual(['Verte']);
    expect(groups()[0].members.length).toBe(2);
    http.verify();
  });
});
