# Sources

Every source is in `data/sources.json`, so that a credits page can be made from it and any agent can fetch the same thing again.

**A new source goes into the list before it is used.** That holds for data, pictures, models, typefaces, and for a page that settled a fact.

| Field           | Holds                                                                                                                                              |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `status`        | `used`: something of it is in the scene. `fact`: it settled a question. `method`: we learned from how it was made. `candidate`: good, not used yet |
| `usedFor`       | what it gives us                                                                                                                                   |
| `page`          | where a person can read about it                                                                                                                   |
| `fetch`, `step` | the address to get it from, and the step that does so. Empty: nothing is fetched                                                                   |
| `license`       | as the source states it, or `not checked`. Never a guess                                                                                           |
| `credit`        | the line for the credits page                                                                                                                      |
| `limits`        | what not to trust it for                                                                                                                           |

- The surfaces and skies are many files, so each has its author, page and license in `data/materials.json`. A credits page reads both.
- A fact about one place names its source where it is used: `streets.json`, `corrections.json`, the table in [scene.md](scene.md).
- Models offered for sale and not bought are in [vehicle-models.md](vehicle-models.md). Once bought, they go into the list, with the license and the receipt's number.
- `test/sources.test.ts` fails if the code downloads from a place, or uses a typeface, that is not listed.

## Before a public launch

Settle each `not checked`, and the rights to the tax photos. Then make the credits page from every entry that is `used` or `fact`.
