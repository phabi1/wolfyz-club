import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Datagrid } from './datagrid';
import { provideTestDefaults } from '../../../../testing/test-providers';

describe('Datagrid', () => {
  let component: Datagrid;
  let fixture: ComponentFixture<Datagrid>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Datagrid],
      providers: [provideTestDefaults()],
    }).compileComponents();

    fixture = TestBed.createComponent(Datagrid);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('columns', [{ name: 'name', header: 'Name' }]);
    fixture.componentRef.setInput('rows', [{ id: 1, name: 'Lucas' }]);
    fixture.componentRef.setInput('total', 30);
    fixture.componentRef.setInput('quickSearch', true);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the selection bar instead of the toolbar while rows are selected', async () => {
    const el: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput('bulkActions', [{ name: 'x', label: 'X', handler: () => {} }]);
    await fixture.whenStable();
    expect(el.querySelector('.dg-search')).not.toBeNull();

    component.selectedRows.set({ reverse: false, ids: [1] });
    await fixture.whenStable();
    expect(el.querySelector('.dg-bulk')).not.toBeNull();
    expect(el.querySelector('.dg-search')).toBeNull();

    component.selectAll();
    await fixture.whenStable();
    expect(el.querySelector('.dg-bulk-link')).toBeNull();

    component.clearSelection();
    await fixture.whenStable();
    expect(el.querySelector('.dg-bulk')).toBeNull();
  });

  it('clears the selection when the filters change', () => {
    component.selectedRows.set({ reverse: true, ids: [] });
    component.onFiltersChange({ status: 'paid' });
    expect(component.selectedRows()).toEqual({ reverse: false, ids: [] });
  });

  it('shows the tabs above the grid', async () => {
    fixture.componentRef.setInput('tabs', { filter: 'status', items: [{ label: 'All', value: '' }] });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-ui-datagrid-tabs')).not.toBeNull();
  });
});
