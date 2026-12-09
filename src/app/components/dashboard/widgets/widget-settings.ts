import type { FormlyFieldConfig } from '@ngx-formly/core';
import { TOTAL_COLORS } from '../../ui/dashboard/widgets/total/total-widget';
import { weatherSettings } from '../../weather/dashboard/settings/weather-settings';

/** A form of the settings of a widget type: fresh fields at each call (Formly changes them) */
export type WidgetSettingsForm = () => FormlyFieldConfig[];

/**
 * The fields of a form for the configurable settings only: a field by its
 * key, a group when some of its fields remain, a keyless field (e.g. the city
 * search) when all the settings it fills (props.settings) are configurable.
 */
export function configurableFields(
  fields: FormlyFieldConfig[],
  configurable: readonly string[],
): FormlyFieldConfig[] {
  return fields.flatMap((field) => {
    if (field.key !== undefined) {
      return configurable.includes(String(field.key)) ? [field] : [];
    }
    if (field.fieldGroup) {
      const fieldGroup = configurableFields(field.fieldGroup, configurable);
      return fieldGroup.length ? [{ ...field, fieldGroup }] : [];
    }
    const settings: string[] = field.props?.['settings'] ?? [];
    return settings.length && settings.every((key) => configurable.includes(key)) ? [field] : [];
  });
}

const COLOR_LABELS: Record<keyof typeof TOTAL_COLORS, string> = {
  blue: $localize`:@@dashboard.settings.color.blue:Blue`,
  sky: $localize`:@@dashboard.settings.color.sky:Sky blue`,
  green: $localize`:@@dashboard.settings.color.green:Green`,
  amber: $localize`:@@dashboard.settings.color.amber:Amber`,
  red: $localize`:@@dashboard.settings.color.red:Red`,
  violet: $localize`:@@dashboard.settings.color.violet:Violet`,
  slate: $localize`:@@dashboard.settings.color.slate:Grey`,
};

const iconField = (): FormlyFieldConfig => ({
  key: 'icon',
  type: 'input',
  props: {
    label: $localize`:@@dashboard.settings.icon:Icon`,
    description: $localize`:@@dashboard.settings.icon.description:Name of a Material Icons icon, e.g. groups, school, event.`,
    maxLength: 50,
  },
});

const urlField = (required = false): FormlyFieldConfig => ({
  key: 'url',
  type: 'input',
  props: {
    label: $localize`:@@dashboard.settings.url:Link`,
    description: $localize`:@@dashboard.settings.url.description:A page of the club (/membership/campaign/{campaign_id}/requests) or an https:// address.`,
    required,
    maxLength: 500,
    pattern: /^(\/(?!\/)|https?:\/\/).*/,
  },
  validation: {
    messages: {
      pattern: $localize`:@@dashboard.settings.url.invalid:Starts with / or https://.`,
    },
  },
});

/** Settings forms of the widget types every dashboard has */
export const DEFAULT_WIDGET_SETTINGS: Record<string, WidgetSettingsForm> = {
  total: () => [
    {
      key: 'title',
      type: 'input',
      props: {
        label: $localize`:@@dashboard.settings.title:Title`,
        required: true,
        maxLength: 100,
      },
    },
    iconField(),
    {
      key: 'color',
      type: 'select',
      props: {
        label: $localize`:@@dashboard.settings.color:Color`,
        options: Object.entries(COLOR_LABELS).map(([value, label]) => ({ value, label })),
      },
    },
    urlField(),
  ],
  'call-to-action': () => [
    {
      key: 'label',
      type: 'input',
      props: {
        label: $localize`:@@dashboard.settings.label:Label`,
        required: true,
        maxLength: 100,
      },
    },
    iconField(),
    urlField(true),
  ],
  weather: weatherSettings,
};
