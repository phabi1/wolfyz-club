import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Table, cardLayout } from './table';
import { provideTestDefaults } from '../../../../../testing/test-providers';

describe('Table', () => {
  let component: Table;
  let fixture: ComponentFixture<Table>;
  const rows = [{ id: 1 }, { id: 2 }, { id: 3 }];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Table],
      providers: [provideTestDefaults()],
    }).compileComponents();

    fixture = TestBed.createComponent(Table);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('columns', []);
    fixture.componentRef.setInput('rows', rows);
    fixture.componentRef.setInput('actions', []);
    fixture.componentRef.setInput('bulkActions', []);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('selects and unselects a row', () => {
    component.toggleRow(rows[1]);
    expect(component.selection()).toEqual({ reverse: false, ids: [2] });
    expect(component.isSelected(rows[1])).toBe(true);
    component.toggleRow(rows[1]);
    expect(component.selection()).toEqual({ reverse: false, ids: [] });
  });

  it('leaves a row out of a selection of every row', () => {
    component.selection.set({ reverse: true, ids: [] });
    component.toggleRow(rows[0]);
    expect(component.isSelected(rows[0])).toBe(false);
    expect(component.isSelected(rows[1])).toBe(true);
  });

  it('selects then unselects the rows of the page', () => {
    component.selection.set({ reverse: false, ids: [9] });
    component.toggleCurrentPage();
    expect(component.selection().ids).toEqual([9, 1, 2, 3]);
    expect(component.isCurrentPageAllSelected()).toBe(true);
    component.toggleCurrentPage();
    expect(component.selection().ids).toEqual([9]);

    component.selection.set({ reverse: true, ids: [2] });
    component.toggleCurrentPage();
    expect(component.selection().ids).toEqual([]);
    component.toggleCurrentPage();
    expect(component.selection().ids).toEqual([1, 2, 3]);
  });
});

describe('cardLayout', () => {
  it('takes the first column as title by default', () => {
    const layout = cardLayout([
      { name: 'a', header: 'A' },
      { name: 'b', header: 'B' },
      { name: 'c', header: 'C', mobile: 'hide' },
    ]);
    expect(layout.title.map((c) => c.name)).toEqual(['a']);
    expect(layout.fields.map((c) => c.name)).toEqual(['b']);
  });

  it('places the columns as asked', () => {
    const layout = cardLayout([
      { name: 'id', header: 'ID', mobile: 'hide' },
      { name: 'avatar', header: 'Avatar', mobile: 'leading' },
      { name: 'first', header: 'First', mobile: 'title' },
      { name: 'last', header: 'Last', mobile: 'title' },
      { name: 'email', header: 'Email', mobile: 'subtitle' },
      { name: 'status', header: 'Status', mobile: 'aside' },
      { name: 'date', header: 'Date' },
    ]);
    expect(layout.leading.map((c) => c.name)).toEqual(['avatar']);
    expect(layout.title.map((c) => c.name)).toEqual(['first', 'last']);
    expect(layout.subtitle.map((c) => c.name)).toEqual(['email']);
    expect(layout.aside.map((c) => c.name)).toEqual(['status']);
    expect(layout.fields.map((c) => c.name)).toEqual(['date']);
  });
});
