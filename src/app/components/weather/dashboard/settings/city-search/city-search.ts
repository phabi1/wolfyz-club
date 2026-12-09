import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { FieldType, FormlyFieldConfig } from '@ngx-formly/core';
import { catchError, debounceTime, distinctUntilChanged, filter, map, of, switchMap } from 'rxjs';
import { Place, WeatherService } from '../../../../../services/weather/weather.service';

/** Results of a search: none yet, places found or the search unavailable */
type Search = { places: Place[]; failed: boolean } | null;

/**
 * Search of a city (keyless field, props.settings: the settings it fills):
 * the place chosen fills the location, latitude and longitude fields of the
 * form.
 */
@Component({
  selector: 'app-dashboard-city-search-field',
  imports: [
    MatAutocompleteModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    ReactiveFormsModule,
  ],
  templateUrl: './city-search.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CitySearchField extends FieldType<FormlyFieldConfig> {
  private readonly weather = inject(WeatherService);

  readonly query = new FormControl<string | Place>('', { nonNullable: true });

  readonly search = toSignal(
    this.query.valueChanges.pipe(
      // The place chosen is written in the input before it is cleared
      filter((value): value is string => typeof value === 'string'),
      map((value) => value.trim()),
      debounceTime(300),
      distinctUntilChanged(),
      switchMap((name) =>
        name.length < 2
          ? of<Search>(null)
          : this.weather.geocode(name).pipe(
              map((places): Search => ({ places, failed: false })),
              catchError(() => of<Search>({ places: [], failed: true })),
            ),
      ),
    ),
    { initialValue: null },
  );

  /** The input is cleared once a place is chosen */
  readonly displayNothing = () => '';

  describe(place: Place): string {
    return [place.region, place.country].filter(Boolean).join(', ');
  }

  choose(place: Place): void {
    // The fields of the weather settings, on the same form as this one
    (this.form as FormGroup).patchValue({
      location: place.name,
      latitude: place.latitude,
      longitude: place.longitude,
    });
    this.form.markAsDirty();
    this.query.setValue('');
  }
}
