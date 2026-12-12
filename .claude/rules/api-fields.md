---
paths:
  - "src/**/*.ts"
  - "src/**/*.html"
---

# API calls: ask only the fields the screen uses

The API sends members' personal data (address, phone, email, birth date,
license, participants of a request...). A call must not load more than the
screen shows.

- **Lists and widgets** (`items()` of the services under
  `src/app/services/`): always pass `fields` with exactly the columns or
  values read in the template, the datagrid columns (`data`) and the row
  actions. Example:
  `fields: ['id', 'license_type', 'member.firstname', 'member.lastname']`.
- **Related entities**: ask only their fields with `relation.field`
  (`member.firstname`), never the whole relation (`member`) unless the page
  shows or edits the whole record. The API always adds the id of the
  related entity.
- **Counts**: a call made only for `total` asks `fields: ['id']` and
  `size: 1`.
- **Detail pages** may load the whole entity, but only if they display or
  edit it.
- When a column, a template binding or a datagrid `data` path is added,
  add its field to the `fields` of the call. A missing field shows as an
  empty cell, not an error: check the page.
- If the API sends a relation or values that no caller reads, the fix
  belongs in the API: remove them in the controller (`serializeItem`), not
  only in the club.
