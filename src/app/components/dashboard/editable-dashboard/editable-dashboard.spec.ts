import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { provideTestDefaults } from '../../../../testing/test-providers';
import { AuthService } from '../../../services/auth.service';
import type { DashboardLayout } from '../../../services/dashboard/dashboard.service';
import { ConfirmDialogService } from '../../../services/ui/confirm-dialog.service';
import { provideDashboardWidgets } from '../../ui/dashboard/widget-registry';
import { EditableDashboard } from './editable-dashboard';

describe('EditableDashboard', () => {
  let component: EditableDashboard;
  let fixture: ComponentFixture<EditableDashboard>;
  let http: HttpTestingController;
  let canEditDefault: boolean;

  const layout = (customized = false): DashboardLayout => ({
    name: 'home',
    widgets: [
      { id: '1', type: 'welcome', x: 0, y: 0, cols: 2, rows: 2, settings: {} },
      { id: '2', type: 'bank-amount', x: 2, y: 0, cols: 1, rows: 3, settings: {} },
    ],
    customized,
    catalog: [
      { type: 'welcome', cols: 2, rows: 2, settings: {} },
      { type: 'bank-amount', cols: 1, rows: 2, settings: { currency: 'EUR' } },
    ],
  });

  async function create(initial = layout()) {
    fixture = TestBed.createComponent(EditableDashboard);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('name', 'home');
    fixture.componentRef.setInput('labels', { welcome: 'Bienvenue' });
    fixture.detectChanges();
    http.expectOne('http://api.test/dashboards/home').flush(initial);
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** Lets the pending promises (confirmation, chained requests) go on */
  const tick = () => new Promise((resolve) => setTimeout(resolve));

  beforeEach(async () => {
    canEditDefault = false;
    await TestBed.configureTestingModule({
      imports: [EditableDashboard],
      providers: [
        provideTestDefaults(),
        // No widget: their lazy chunks would still be loading when the test ends.
        provideDashboardWidgets({}),
        { provide: AuthService, useValue: { hasPermission: () => canEditDefault } },
        { provide: ConfirmDialogService, useValue: { confirm: () => of(true) } },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  /** Items of the menu of the floating button (rendered in the overlay) */
  async function menuItems(): Promise<string[]> {
    (fixture.nativeElement.querySelector('.dashboard-fab') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    return Array.from(document.querySelectorAll('.mat-mdc-menu-panel [mat-menu-item]') as NodeListOf<HTMLElement>).map(
      (item) => item.textContent!.trim(),
    );
  }

  it('shows the dashboard of the user', async () => {
    await create();
    expect(component.widgets().map((widget) => widget.id)).toEqual(['1', '2']);
    expect(fixture.nativeElement.querySelector('.toolbar')).toBeNull();
    expect(fixture.nativeElement.querySelector('.dashboard-fab')).toBeTruthy();
  });

  it('offers the reset once customized, and the default layout to its editors', async () => {
    canEditDefault = true;
    await create(layout(true));
    const items = await menuItems();
    expect(items).toHaveLength(3);
    expect(items[1]).toContain('Reset');
    expect(items[2]).toContain('Edit the default dashboard');
  });

  it('adds a widget below the others and removes one', async () => {
    await create();
    component.customize();

    component.add(component.catalog()[1]);
    const added = component.draft()[2];
    expect(added).toEqual(
      expect.objectContaining({ type: 'bank-amount', x: 0, y: 3, cols: 1, rows: 2, settings: { currency: 'EUR' } }),
    );
    expect(added.id).toBeTruthy();

    component.remove(component.draft()[0]);
    expect(component.draft().map((widget) => widget.type)).toEqual(['bank-amount', 'bank-amount']);
    // The layout shown outside of the edit mode is untouched
    expect(component.layout()!.widgets).toHaveLength(2);
  });

  it('customizes directly when it is the only action', async () => {
    await create();
    (fixture.nativeElement.querySelector('.dashboard-fab') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(document.querySelector('.mat-mdc-menu-panel')).toBeNull();
    expect(component.mode()).toBe('mine');
    expect(fixture.nativeElement.querySelector('.dashboard-fab')).toBeNull();
  });

  it('customizes from the menu of the floating button, hidden while editing', async () => {
    await create(layout(true));
    expect(await menuItems()).toHaveLength(2);
    (document.querySelector('.mat-mdc-menu-panel .customize') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(component.mode()).toBe('mine');
    expect(fixture.nativeElement.querySelector('.dashboard-fab')).toBeNull();
    expect(fixture.nativeElement.querySelector('.toolbar')).toBeTruthy();
  });

  it('saves the layout of the user', async () => {
    await create();
    component.customize();
    component.remove(component.draft()[1]);

    const saved = component.save();
    const request = http.expectOne('http://api.test/dashboards/home/me');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body.widgets.map((widget: { id: string }) => widget.id)).toEqual(['1']);
    request.flush({ ...layout(true), widgets: [layout().widgets[0]] });
    await saved;

    expect(component.mode()).toBe('view');
    expect(component.layout()!.customized).toBe(true);
    expect(component.widgets()).toHaveLength(1);
  });

  it('cancels the changes', async () => {
    await create();
    component.customize();
    component.remove(component.draft()[0]);
    component.cancel();
    expect(component.widgets()).toHaveLength(2);
  });

  it('resets the dashboard of the user', async () => {
    await create(layout(true));
    const reset = component.reset();
    await tick();
    const request = http.expectOne('http://api.test/dashboards/home/me');
    expect(request.request.method).toBe('DELETE');
    request.flush(layout());
    await reset;
    expect(component.layout()!.customized).toBe(false);
  });

  it('edits the default layout', async () => {
    canEditDefault = true;
    await create();

    const editing = component.editDefault();
    http.expectOne('http://api.test/dashboards/home/default').flush(layout());
    await editing;
    expect(component.mode()).toBe('default');

    const saved = component.save();
    const request = http.expectOne('http://api.test/dashboards/home/default');
    expect(request.request.method).toBe('PUT');
    request.flush(layout());
    await tick();
    http.expectOne('http://api.test/dashboards/home').flush(layout());
    await saved;
    expect(component.mode()).toBe('view');
  });

  it('shows the validation error of the API', async () => {
    await create();
    component.customize();
    const saved = component.save();
    http
      .expectOne('http://api.test/dashboards/home/me')
      .flush({ error: 'invalid_widgets', message: 'Widget 0: outside of the grid.' }, { status: 400, statusText: 'Bad Request' });
    await saved;
    expect(component.error()).toBe('Widget 0: outside of the grid.');
    expect(component.mode()).toBe('mine');
  });
});
