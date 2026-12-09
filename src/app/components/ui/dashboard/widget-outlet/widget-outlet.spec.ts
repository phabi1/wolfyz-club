import { Component, input } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideDashboardWidgets } from '../widget-registry';

import { WidgetOutlet } from './widget-outlet';
import { provideTestDefaults } from '../../../../../testing/test-providers';

@Component({ selector: 'app-status', template: '{{ status() }}' })
class Status {
  status = input('');
}

describe('WidgetOutlet', () => {
  let fixture: ComponentFixture<WidgetOutlet>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WidgetOutlet],
      providers: [
        provideTestDefaults(),
        provideDashboardWidgets({ status: () => Promise.resolve(Status) }),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(WidgetOutlet);
  });

  async function render(type: string, settings: Record<string, any>): Promise<string> {
    fixture.componentRef.setInput('type', type);
    fixture.componentRef.setInput('settings', settings);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement.textContent.trim();
  }

  it('renders nothing for an unknown type', async () => {
    expect(await render('unknown', {})).toBe('');
  });

  it('gives the settings the component declares, ignores the others', async () => {
    expect(await render('status', { status: 'paid', subtitle: 'no longer an input' })).toBe('paid');
  });
});
