import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TOTAL_COLORS, TotalWidget } from './total-widget';
import { provideTestDefaults } from '../../../../../../testing/test-providers';

describe('TotalWidget', () => {
  let fixture: ComponentFixture<TotalWidget>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TotalWidget],
      providers: [provideTestDefaults()],
    }).compileComponents();

    fixture = TestBed.createComponent(TotalWidget);
    fixture.componentRef.setInput('count', 12);
    fixture.componentRef.setInput('title', 'Cours');
  });

  const element = () => fixture.nativeElement as HTMLElement;

  it('shows the count in the badge without icon', () => {
    fixture.detectChanges();
    expect(element().querySelector('.metric-badge')!.textContent!.trim()).toBe('12');
    expect(element().querySelector('.icon-badge')).toBeNull();
  });

  it('shows the icon in the badge and the count beside', () => {
    fixture.componentRef.setInput('icon', 'school');
    fixture.componentRef.setInput('subtitle', 'total');
    fixture.detectChanges();
    expect(element().querySelector('.icon-badge mat-icon')!.textContent).toBe('school');
    expect(element().querySelector('.count')!.textContent).toBe('12');
    expect(element().textContent).toContain('total');
    expect(element().querySelector('.metric-badge')).toBeNull();
  });

  it('takes the colors of its palette, sky otherwise', () => {
    fixture.componentRef.setInput('color', 'green');
    fixture.detectChanges();
    expect(element().style.getPropertyValue('--total-fg')).toBe(TOTAL_COLORS.green.fg);

    fixture.componentRef.setInput('color', 'nope');
    fixture.detectChanges();
    expect(element().style.getPropertyValue('--total-fg')).toBe(TOTAL_COLORS.sky.fg);
  });
});
