import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Tabs } from './tabs';

describe('Tabs', () => {
  let fixture: ComponentFixture<Tabs>;
  let component: Tabs;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Tabs] }).compileComponents();
    fixture = TestBed.createComponent(Tabs);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('tabs', {
      filter: 'status',
      items: [
        { label: 'All', value: '', count: 12 },
        { label: 'Paid', value: 'paid', count: 4 },
        { label: 'Pending', value: 'pending' },
      ],
    });
    fixture.componentRef.setInput('filters', { search: 'x', status: 'paid' });
    await fixture.whenStable();
  });

  it('marks the tab of the filter value', () => {
    const tabs = fixture.nativeElement.querySelectorAll('.dg-tab') as NodeListOf<HTMLElement>;
    expect(tabs.length).toBe(3);
    expect(tabs[1].classList).toContain('on');
    expect(tabs[0].textContent).toContain('12');
    expect(tabs[2].querySelector('.dg-tab-count')).toBeNull();
  });

  it('sets the filter, keeping the others', () => {
    const emitted: unknown[] = [];
    component.filtersChange.subscribe((value) => emitted.push(value));
    (fixture.nativeElement.querySelectorAll('.dg-tab')[0] as HTMLElement).click();
    (fixture.nativeElement.querySelectorAll('.dg-tab')[1] as HTMLElement).click();
    expect(emitted).toEqual([{ search: 'x', status: '' }]);
  });
});
