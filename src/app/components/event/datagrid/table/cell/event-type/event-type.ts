import { Component, computed } from '@angular/core';
import { Cell } from '../../../../../ui/datagrid/cell';
import { eventTypeLabel } from '../../../../../../models/event/event';

@Component({
  selector: 'app-event-type',
  template: '{{ label() }}',
})
export class EventType extends Cell<string> {
  readonly label = computed(() => eventTypeLabel(this.value()));
}
