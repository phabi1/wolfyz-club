import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Pagination, pageItems } from './pagination';

describe('Pagination', () => {
  let component: Pagination;
  let fixture: ComponentFixture<Pagination>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Pagination],
    }).compileComponents();

    fixture = TestBed.createComponent(Pagination);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the range of the rows of the page', async () => {
    fixture.componentRef.setInput('total', 139);
    fixture.componentRef.setInput('count', 25);
    fixture.componentRef.setInput('size', 25);
    fixture.componentRef.setInput('currentPage', 2);
    await fixture.whenStable();
    expect(component.from()).toBe(26);
    expect(component.to()).toBe(50);
    expect(component.totalPages()).toBe(6);
  });

  it('goes back to the first page when the size changes', () => {
    const emitted: { page: number; size: number }[] = [];
    component.paginationChange.subscribe((value) => emitted.push(value));
    fixture.componentRef.setInput('currentPage', 3);
    component.onSize(50);
    component.onSize(10);
    expect(emitted).toEqual([{ page: 1, size: 50 }]);
  });

  it('ignores pages out of range', () => {
    const emitted: unknown[] = [];
    component.paginationChange.subscribe((value) => emitted.push(value));
    fixture.componentRef.setInput('total', 30);
    component.onPage(0);
    component.onPage(4);
    component.onPage(3);
    expect(emitted).toEqual([{ page: 3, size: 10 }]);
  });
});

describe('pageItems', () => {
  it('lists every page when there are few', () => {
    expect(pageItems(2, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it('keeps the first, the last and the pages around the current one', () => {
    expect(pageItems(1, 10)).toEqual([1, 2, 3, 4, 5, null, 10]);
    expect(pageItems(5, 10)).toEqual([1, null, 4, 5, 6, null, 10]);
    expect(pageItems(10, 10)).toEqual([1, null, 6, 7, 8, 9, 10]);
  });
});
