import type { FormlyFieldConfig } from '@ngx-formly/core';
import type { WidgetSettingsForm } from '../../../dashboard/widgets/widget-settings';
import { CitySearchField } from './city-search/city-search';

const coordinateField = (
  key: 'latitude' | 'longitude',
  label: string,
  max: number,
): FormlyFieldConfig => ({
  key,
  type: 'input',
  className: 'flex-1',
  props: { label, type: 'number', min: -max, max, step: 0.0001 },
});

/** Settings of the weather widget: its place, searched by city or typed */
export const weatherSettings: WidgetSettingsForm = () => [
  {
    type: CitySearchField,
    props: {
      label: $localize`:@@dashboard.settings.citySearch:Search a city`,
      settings: ['location', 'latitude', 'longitude'],
    },
  },
  {
    key: 'location',
    type: 'input',
    props: {
      label: $localize`:@@dashboard.settings.location:Place`,
      description: $localize`:@@dashboard.settings.location.description:Name shown, e.g. the city or the gym.`,
      maxLength: 100,
    },
  },
  {
    fieldGroupClassName: 'flex gap-4',
    fieldGroup: [
      coordinateField('latitude', $localize`:@@dashboard.settings.latitude:Latitude`, 90),
      coordinateField('longitude', $localize`:@@dashboard.settings.longitude:Longitude`, 180),
    ],
  },
];
