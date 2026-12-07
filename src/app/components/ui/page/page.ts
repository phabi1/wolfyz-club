import type { UrlTree } from '@angular/router';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Header } from './header/header';
import type { PageAction } from './action';

@Component({
  selector: 'app-ui-page',
  imports: [Header],
  templateUrl: './page.html',
  styleUrls: ['./page.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Page {
  headingTitle = input('');
  headingSubtitle = input('');
  actions = input<PageAction[]>([]);
  /** A URL, or a UrlTree to carry query parameters */
  backLink = input<string | UrlTree>('');
  /** Uses the whole width of the screen instead of a centered column */
  fullWidth = input(false);
}
