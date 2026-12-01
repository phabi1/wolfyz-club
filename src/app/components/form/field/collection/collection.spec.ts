import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import { FormlyFieldConfig, FormlyForm } from '@ngx-formly/core';
import { provideTestDefaults } from '../../../../../testing/test-providers';
import { firstValueFrom } from 'rxjs';
import { Collection } from './collection';

@Component({
  imports: [FormlyForm, ReactiveFormsModule],
  template: `<formly-form [form]="form" [fields]="fields" [model]="model"></formly-form>`,
})
class Host {
  form = new FormGroup({});
  model: any = {
    methods: [{ id: 'm1', title: 'En 2 fois', periods: [{ date: '2027-01-01' }, { date: '2027-02-01' }] }],
  };
  fields: FormlyFieldConfig[] = [
    {
      key: 'methods',
      type: 'collection',
      fieldArray: {
        fieldGroup: [
          { key: 'title', type: 'input' },
          {
            key: 'periods',
            type: 'collection',
            fieldArray: { fieldGroup: [{ key: 'date', type: 'input' }] },
          },
        ],
      },
    },
  ];
}

describe('Collection', () => {
  let fixture: ComponentFixture<Host>;
  let collection: Collection;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Host],
      providers: [provideTestDefaults()],
    }).compileComponents();

    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await fixture.whenStable();
    collection = fixture.debugElement.query(By.directive(Collection)).componentInstance;
  });

  it('should create', () => {
    expect(collection).toBeTruthy();
  });

  it('restores an edited item whose nested collection changed length on cancel', async () => {
    collection.editItem(0);
    fixture.detectChanges();

    // Edits in the dialog: title changed, one installment added.
    const item = collection.field.fieldGroup![0];
    item.formControl!.get('title')!.setValue('Changed');
    const periods = item.fieldGroup!.find((field) => field.key === 'periods')!;
    const nested = Object.create(Collection.prototype) as Collection;
    nested.field = periods as any;
    nested.add(undefined, { date: '2027-03-01' });
    expect(fixture.componentInstance.model.methods[0].periods.length).toBe(3);

    const dialog = TestBed.inject(MatDialog);
    const closed = firstValueFrom(dialog.openDialogs[0].afterClosed());
    dialog.closeAll();
    await closed;
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.componentInstance.model.methods[0]).toEqual({
      id: 'm1',
      title: 'En 2 fois',
      periods: [{ date: '2027-01-01' }, { date: '2027-02-01' }],
    });
    expect(fixture.componentInstance.form.value).toEqual({
      methods: [
        { title: 'En 2 fois', periods: [{ date: '2027-01-01' }, { date: '2027-02-01' }] },
      ],
    });
  });
});
