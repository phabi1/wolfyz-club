import { Component, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { FieldType, FormlyFieldConfig, FormlyModule } from '@ngx-formly/core';

export type StepperProps = {
  /** Steps must be completed in order (default: true). */
  linear?: boolean;
  orientation?: 'horizontal' | 'vertical';
  previousText?: string;
  nextText?: string;
  /** Label of the submit button shown on the last step (none when empty). */
  submitText?: string;
  /** Disables the submit button (e.g. while saving). */
  submitDisabled?: boolean;
};

/**
 * Multi-step form. Each child of `fieldGroup` is a step; its `props.label`
 * is the step title and `props.description` an optional hint.
 *
 * ```ts
 * {
 *   type: 'stepper',
 *   props: { submitText: 'Create' },
 *   fieldGroup: [
 *     { props: { label: 'Step 1' }, fieldGroup: [...] },
 *     { props: { label: 'Step 2' }, fieldGroup: [...] },
 *   ],
 * }
 * ```
 *
 * The submit button is a `type="submit"` button: wrap the formly form in a
 * `<form (ngSubmit)>` to handle it.
 */
// Default change detection: step validity and props are read from mutable formly state.
@Component({
  selector: 'app-formly-stepper-field',
  imports: [FormlyModule, MatStepperModule, MatButtonModule],
  templateUrl: './stepper-field.html',
  styleUrl: './stepper-field.css',
})
export class StepperFieldType extends FieldType<FormlyFieldConfig<StepperProps>> {
  private readonly stepper = viewChild(MatStepper);

  override defaultOptions = {
    props: {
      linear: true,
      orientation: 'horizontal' as const,
      previousText: $localize`:@@common.button.previous:Previous`,
      nextText: $localize`:@@common.button.next:Next`,
    },
  };

  get steps(): FormlyFieldConfig[] {
    return (this.field.fieldGroup ?? []).filter((step) => !step.hide);
  }

  /** A step is valid when every visible field it contains is valid. */
  isValid(field: FormlyFieldConfig): boolean {
    if (field.hide) {
      return true;
    }
    if (field.key !== undefined && field.key !== null) {
      return !field.formControl || field.formControl.valid;
    }
    return (field.fieldGroup ?? []).every((child) => this.isValid(child));
  }

  next(step: FormlyFieldConfig): void {
    if (!this.isValid(step)) {
      this.markAsTouched(step);
      return;
    }
    this.stepper()?.next();
  }

  previous(): void {
    this.stepper()?.previous();
  }

  private markAsTouched(field: FormlyFieldConfig): void {
    if (field.hide) {
      return;
    }
    if (field.key !== undefined && field.key !== null) {
      field.formControl?.markAllAsTouched();
      return;
    }
    (field.fieldGroup ?? []).forEach((child) => this.markAsTouched(child));
  }
}
