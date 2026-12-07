import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CellOutlet } from './cell-outlet';
import { provideTestDefaults } from '../../../../../../testing/test-providers';

describe('CellOutlet', () => {
  let component: CellOutlet;
  let fixture: ComponentFixture<CellOutlet>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CellOutlet],
      providers: [provideTestDefaults()],
    }).compileComponents();

    fixture = TestBed.createComponent(CellOutlet);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('row', {});
    fixture.componentRef.setInput('column', { name: 'name', header: 'Name' });
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('gives the options of the column to the cell', async () => {
    fixture.componentRef.setInput('row', { status: 'paid' });
    fixture.componentRef.setInput('column', {
      name: 'status',
      header: 'Status',
      cell: { type: 'badge', options: { mapping: { paid: { color: 'success', label: 'Paid' } } } },
    });
    // The cell is loaded lazily.
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('app-ui-badge')).not.toBeNull();
    });

    const badge = fixture.nativeElement.querySelector('app-ui-badge') as HTMLElement;
    expect(badge.textContent?.trim()).toBe('Paid');
    expect(badge.className).toContain('bg-green-500');
  });
});
