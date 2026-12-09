import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AuthService } from '../../../../services/auth.service';
import { Welcome } from './welcome';

describe('Welcome', () => {
  let fixture: ComponentFixture<Welcome>;
  const firstName = signal('');

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Welcome],
      providers: [{ provide: AuthService, useValue: { firstName } }],
    }).compileComponents();
    fixture = TestBed.createComponent(Welcome);
  });

  const title = () =>
    (fixture.nativeElement.querySelector('h3') as HTMLElement).textContent!.trim();

  it('greets the user by their first name', () => {
    firstName.set('Jane');
    fixture.detectChanges();
    expect(title()).toBe('Bienvenue, Jane');
  });

  it('greets without a name when there is none', () => {
    firstName.set('');
    fixture.detectChanges();
    expect(title()).toBe('Bienvenue sur votre espace club');
  });
});
