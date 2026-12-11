import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NotFound } from './not-found';
import { provideTestDefaults } from '../../../testing/test-providers';

describe('NotFound', () => {
  let component: NotFound;
  let fixture: ComponentFixture<NotFound>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NotFound],
      providers: [provideTestDefaults()],
    }).compileComponents();

    fixture = TestBed.createComponent(NotFound);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('explains the page does not exist and links home', () => {
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Page not found');
    expect(element.querySelector('a')?.getAttribute('href')).toBe('/');
  });
});
