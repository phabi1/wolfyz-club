import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ParticipantItem } from './participant-item';
import { provideTestDefaults } from '../../../../../../../testing/test-providers';

describe('ParticipantItem', () => {
  let component: ParticipantItem;
  let fixture: ComponentFixture<ParticipantItem>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ParticipantItem],
      providers: [provideTestDefaults()],
    }).compileComponents();

    fixture = TestBed.createComponent(ParticipantItem);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('participant', { firstname: 'John', lastname: 'Doe', address: { line1: '1 rue de la Paix', line2: '', city: 'Paris', zipcode: '75000', country: 'FR' }, agree_photo: true, agree_exit: false });
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the certificate date and the doctor for a competition license only', async () => {
    fixture.componentRef.setInput('participant', {
      ...component.participant(),
      license_type: 'competition',
      medical_certificate_date: '2026-09-15',
      doctor: 'Dr Exemple',
    });
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('15/09/2026');
    expect(el.textContent).toContain('Dr Exemple');

    fixture.componentRef.setInput('participant', { ...component.participant(), license_type: 'hobby' });
    await fixture.whenStable();
    expect(el.textContent).not.toContain('Dr Exemple');
  });

  it("shows the Pass'Sport code without check buttons by default", async () => {
    fixture.componentRef.setInput('participant', { ...component.participant(), pass_sport_code: 'AB12', pass_sport_status: 'pending' });
    await fixture.whenStable();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('AB12');
    expect(el.querySelector('[data-testid="pass-sport-status"]')).toBeTruthy();
    expect(el.querySelector('[data-testid="pass-sport-validate"]')).toBeNull();
  });

  it("emits the Pass'Sport check of the staff", async () => {
    const emitted: string[] = [];
    component.passSportStatusChange.subscribe((status) => emitted.push(status));
    fixture.componentRef.setInput('participant', { ...component.participant(), pass_sport_code: 'AB12', pass_sport_status: 'validated' });
    fixture.componentRef.setInput('canCheckPassSport', true);
    await fixture.whenStable();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[data-testid="pass-sport-validate"]')).toBeNull();
    (el.querySelector('[data-testid="pass-sport-refuse"]') as HTMLButtonElement).click();
    expect(emitted).toEqual(['refused']);
  });
});
