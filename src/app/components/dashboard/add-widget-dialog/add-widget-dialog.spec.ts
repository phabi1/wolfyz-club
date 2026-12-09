import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

import { provideTestDefaults } from '../../../../testing/test-providers';
import type { WidgetPreset } from '../../ui/dashboard/widget';
import { AddWidgetDialog } from './add-widget-dialog';

describe('AddWidgetDialog', () => {
  let fixture: ComponentFixture<AddWidgetDialog>;
  let close: ReturnType<typeof vi.fn>;

  const preset = (name: string, settings: Record<string, any> = {}): WidgetPreset => ({
    preset: name,
    type: 'total',
    cols: 2,
    rows: 1,
    settings,
  });
  const presets = [
    { preset: preset('total-periods'), label: 'Total des périodes' },
    { preset: preset('cta-website', { icon: 'public' }), label: 'Lien : site du club' },
  ];

  beforeEach(async () => {
    close = vi.fn();
    await TestBed.configureTestingModule({
      imports: [AddWidgetDialog],
      providers: [
        provideTestDefaults(),
        { provide: MAT_DIALOG_DATA, useValue: { presets } },
        { provide: MatDialogRef, useValue: { close } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(AddWidgetDialog);
    fixture.detectChanges();
  });

  const shown = () =>
    Array.from(fixture.nativeElement.querySelectorAll('.preset') as NodeListOf<HTMLElement>).map(
      (item) => item.textContent!.trim(),
    );

  it('lists the presets with their icon', () => {
    expect(shown()).toEqual(['widgetsTotal des périodes', 'publicLien : site du club']);
  });

  it('searches by label, case and accents ignored', () => {
    fixture.componentInstance.search.set('PERIODE');
    fixture.detectChanges();
    expect(shown()).toEqual(['widgetsTotal des périodes']);

    fixture.componentInstance.search.set('nope');
    fixture.detectChanges();
    expect(shown()).toEqual([]);
    expect(fixture.nativeElement.querySelector('.empty')).toBeTruthy();
  });

  it('closes with the chosen preset', () => {
    (fixture.nativeElement.querySelectorAll('.preset')[1] as HTMLButtonElement).click();
    expect(close).toHaveBeenCalledWith(presets[1].preset);
  });
});
