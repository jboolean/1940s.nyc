# The factory

A set of agents that turns the tax photos of a street face into 3D buildings, and gets better at it by itself. The product is this way of working. What it builds is a test piece until the owner says it is good enough for a neighborhood.

## The climb

    export STREET_VIEW_STORE=… STREET_VIEW_DB=… NODE_USE_ENV_PROXY=1
    node factory/climb.ts --rounds 1 --money 5

One round:

1. **Draw** three or four neighbours on one street, at random, on a block never seen before. No address can be given.
2. **Build** the street face twice: once by `champion/`, the best way of working so far, once by `challenger/`, a copy with one thing changed. Each has the same money.
3. **Score.** An inspector who does not know which is which gives each model four marks of 25: form, parts, photo, surface. Score = quality - 20 x dollars per building (`goal.json`). A building that did not get made scores 0.
4. **Keep the better one.** The challenger must be ahead by 2 points, else the champion stays.
5. **Teach.** The teacher sees the champion's faults and pictures and all earlier contests, and writes the next challenger. It may change any text and the plan: models, effort, how many neighbours one agent does. It may not touch the inspector or the goal.
6. **Stock.** The librarian adds good houses of a new form to the library. All other models leave the project for the store.

A round stopped by a limit goes on where it was. Commit after every round.

| File                                            | Is                                                                    |
| ----------------------------------------------- | --------------------------------------------------------------------- |
| `SCORES.md`                                     | every round in a line: read this first                                |
| `champion/`                                     | the present way of working: texts of the roles, parts and `plan.json` |
| `challenger/`                                   | the same with one change; `change.json` says what, why and by whom    |
| `roles/`                                        | inspector, teacher and librarian: they serve both versions            |
| `rounds/`                                       | lots, marks, faults, prices, and tools the teacher asks for           |
| `library.json`                                  | finished houses that new ones start from                              |
| `$STREET_VIEW_STORE/factory/rounds/<round>.jpg` | photo and model, champion left, challenger right                      |

One round is a small sample, so a lucky win is possible. A bad champion loses to a later challenger; the margin keeps out the smallest differences.

## Who does what in building

| Role     | Gets                                                    | Hands over                                 |
| -------- | ------------------------------------------------------- | ------------------------------------------ |
| Foreman  | a photo per building of the row, the library's pictures | example or from scratch, width, what it is |
| Surveyor | the row's photos                                        | per building the photo and four corners    |
| Builder  | the straightened fronts, an example, `parts.md`         | `trial/<house>/model.ts`                   |

Programs are their tools: `flat.sh` straightens a front to a ruler in metres and solves the camera; `look.sh` takes pictures of a model. `survey.py` and `job.py` write the jobs, `hire.ts` starts one agent and books its cost in `ledger.jsonl` in the store. Only `climb.ts` calls these.

To put a way of working in the challenger that needs a new program, add a setting to `plan.json` (and to `Plan` in `climb.ts`) that is off in the champion.
