import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { FormlyFieldConfig, FormlyForm } from '@ngx-formly/core';
import { provideTestDefaults } from '../../../../../../testing/test-providers';

@Component({
  imports: [FormlyForm, ReactiveFormsModule],
  template: `<form [formGroup]="form" (ngSubmit)="submitted = true">
    <formly-form [form]="form" [fields]="fields" [model]="model"></formly-form>
  </form>`,
})
class Host {
  submitted = false;
  form = new FormGroup<any>({});
  model: Record<string, unknown> = {};
  fields: FormlyFieldConfig[] = [
    {
      type: 'stepper',
      props: { submitText: 'Create' },
      fieldGroup: [
        {
          props: { label: 'First' },
          fieldGroup: [{ key: 'a', type: 'input', props: { label: 'A', required: true } }],
        },
        {
          props: { label: 'Second' },
          fieldGroup: [{ key: 'b', type: 'input', props: { label: 'B' } }],
        },
      ],
    },
  ];
}

describe('StepperFieldType', () => {
  let fixture: ComponentFixture<Host>;

  const headers = () =>
    Array.from(fixture.nativeElement.querySelectorAll('mat-step-header')) as HTMLElement[];
  const selectedIndex = () =>
    headers().findIndex((header) => header.getAttribute('aria-selected') === 'true');
  // Buttons of the current step only (all the steps are in the DOM).
  const button = (text: string) =>
    (
      Array.from(
        fixture.nativeElement.querySelectorAll('.mat-horizontal-stepper-content-current button'),
      ) as HTMLButtonElement[]
    ).find((b) => b.textContent?.trim() === text);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Host],
      providers: [provideTestDefaults()],
    }).compileComponents();

    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('renders one step per field group', () => {
    expect(headers().map((h) => h.querySelector('.mat-step-text-label')?.textContent?.trim())).toEqual(['First', 'Second']);
  });

  it('does not go to the next step while the current one is invalid', async () => {
    button('Next')!.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(selectedIndex()).toBe(0);
    expect(fixture.componentInstance.form.get('a')?.touched).toBe(true);
  });

  it('goes to the next step once the current one is valid', async () => {
    fixture.componentInstance.form.get('a')!.setValue('value');
    fixture.detectChanges();
    button('Next')!.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(selectedIndex()).toBe(1);
    expect(button('Next')).toBeUndefined();
    expect(button('Create')).toBeTruthy();
  });
});
