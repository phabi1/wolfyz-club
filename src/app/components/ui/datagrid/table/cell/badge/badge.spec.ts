import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BadgeCell } from './badge';

describe('BadgeCell', () => {
  let fixture: ComponentFixture<BadgeCell>;

  async function render(value: unknown): Promise<HTMLElement | null> {
    fixture = TestBed.createComponent(BadgeCell);
    fixture.componentRef.setInput('value', value);
    fixture.componentRef.setInput('mapping', {
      paid: { color: 'success', label: 'Paid' },
      cancelled: { color: 'danger', label: 'Cancelled' },
    });
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture.nativeElement.querySelector('app-ui-badge');
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [BadgeCell] }).compileComponents();
  });

  it('shows the label and colour of a mapped value', async () => {
    const badge = (await render('cancelled'))!;
    expect(badge.textContent?.trim()).toBe('Cancelled');
    expect(badge.className).toContain('bg-red-500');
  });

  it('shows an unknown value as a neutral badge', async () => {
    const badge = (await render('refunded'))!;
    expect(badge.textContent?.trim()).toBe('refunded');
    expect(badge.className).toContain('bg-slate-500');
  });

  it('shows a dash without value', async () => {
    expect(await render(null)).toBeNull();
    expect(fixture.nativeElement.textContent.trim()).toBe('—');
  });
});
