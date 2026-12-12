---
paths:
  - "src/app/components/**/dashboard/**"
  - "src/app/components/ui/dashboard/**"
---

# Dashboard widgets read their data from a source

A widget gets its data only through a dashboard source:
`DashboardService.source<T>(name, params)`, i.e.
`GET /dashboards/sources/{name}`. It never calls a business service
(`RequestService`, `SubscriptionService`, `LessonService`,
`BillingService`...) nor `HttpClient` itself.

**Why:** the API checks who may read a source from the permissions of the
presets that use it, and a source sends only what the widget shows. A
business endpoint sends whole records, and the user of a dashboard may
not have its permission.

## In the club

- The source name comes from the preset settings (`settings.source`), as a
  required `source` input of the widget; do not hard-code it.
- Send the page parameters with `inject(DASHBOARD_SOURCE_PARAMS)` (e.g.
  `campaign_id`) and the preset filters; the page parameters win:
  `source(this.source(), { ...this.filters(), ...this.params })`.
- Subscribe in an `effect` and unsubscribe in `onCleanup`. Show a loading
  state, and an empty state on error (`503 source_unavailable` included).
- Type the data: `source<{ value: number }>(...)`, then read `data`.
- Model: `src/app/components/dashboard/widgets/total/total.ts`.

## In the API (wolfyz-api), when no source fits

- A class implementing `App\Dashboard\Source\SourceInterface`, e.g. in
  `src/<Module>/Dashboard/Source/`, that returns only the values the widget
  shows (no whole entities, no personal data it does not display). Reuse
  a use case through the use case bus when one exists. Throw
  `\InvalidArgumentException` for bad parameters (400) and
  `SourceUnavailableException` when an outside service fails (503).
- A service tagged `['name' => 'dashboard.source', 'value' => '<name>']`
  in `config/services/<module>.php`.
- The preset(s) of the widget with `settings.source` set to that name and
  the `permissions` needed to read it (in `<Module>Presets.php`). A source
  that no preset uses answers 404.
- A unit test of the source.

Some older widgets still call business services directly; move them to a
source when changing them.
