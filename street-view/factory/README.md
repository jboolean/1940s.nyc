# The factory

A set of agents that turns the tax photos of a street face into 3D buildings, and gets better at it by itself. The product is this way of working. What it builds is a test piece until the owner says it is good enough for a neighborhood.

## The climb

    export STREET_VIEW_STORE=… STREET_VIEW_DB=… NODE_USE_ENV_PROXY=1
    node factory/climb.ts --rounds 1 --money 5

One round:

1. **Draw** three or four neighbours on one street, at random, on a block never seen before. No address can be given.
2. **Build** the street face twice: once by `champion/`, the best way of working so far, once by `challenger/`, a copy with one thing changed. Each has the same money.
3. **Score.** An inspector who does not know which is which grades each model from 0 to 100, as someone walking past would: the worst thing near eye level sets the grade. Score = grade - 20 x dollars per building (`goal.json`). A building that did not get made scores 0.
4. **Decide.** The higher score stays or becomes the champion. The same two meet again on new street faces until one is ahead by more than luck can explain, or six faces are done; the score is taken over all their meetings. Luck was measured on 25 December: the champion against itself differed by 10 points a house, so by 5 on four houses and 2 on twenty-four. A lead counts as clear at twice that: 10 points after one face of four houses, 6 after three, 4 after six.
5. **Next challenger.** The first change waiting in `queue/`, or, if none waits, the teacher's. The teacher sees the champion's faults and pictures, all earlier contests, the owner's remarks and `ideas.md`. It may change any text and the plan: models, effort, how many neighbours one agent does. It may not touch the inspector or the goal.
6. **Stock.** The librarian adds good houses of a new form to the library. All other models leave the project for the store.

`node factory/graph.ts <file.html>` draws the scores of all rounds as a web page.

## Questioning the design

The climb only takes small steps, and everybody in it is shown the design first and asked to better it. So `node factory/outside.ts` hires somebody from outside. It first gets only the owner's wish and raw photos and designs its own way. Then it sees ours, and names the assumptions nobody chose, at most three other ways, a cheap test for each, and questions for the owner. The answer is kept in `outside/`.

The climb refuses to go on when 5 rounds have passed without this, or 2 rounds without a `result` written under the first proposal. The outsider may question everything, the score, the inspector and the owner's own wishes included; only the owner changes those.

`node factory/street.ts <out> --across <metres> --walk <metres> <models>` stands finished models side by side in a plain street and takes four pictures: from the road, down the street, from across it and from the sidewalk. It costs nothing. It was made for the outsider's first proposal: judge a stretch of street, not single houses on grey ground.

## The right house

Before the inspector grades, the checker (`checker.ts`, `roles/checker.md`) compares the front each model was built from with the photo taken for that lot: the pointer on the board, door numbers, neighbours. If it is another house, the grade is 0. The owner allowed this on 24 December, after a row built one lot off had won round 12.

## Two photos of one building

A second photo fills what the first does not see. Corners marked by hand differ by up to half a window, so `lineUp.ts` finds patches of the first straightened wall in the second and moves the second's corners until they agree, to about 5 cm. If they do not, `flat.sh` refuses the photo.

## Training the inspector

The inspector stands in for the owner. `owner-grades.json` holds the owner's grades and remarks. `node factory/calibrate.ts <try>` lets the inspector grade the same buildings, without telling it the owner's grades, and says how far apart they are. On 24 December the first inspector was 23 points too high. The second was 8 points off on the eight buildings it was tuned on, and 12 on seven new ones, nearly all of it from one corner building whose side wall was missing. The present one knows that fault. On seven buildings it had never seen (25 December) it was 4 points off on average, 9 at most, and 2 too high. Since the visitor stands in the road (25 December, from round 24 on) it sees the houses from there; on the owner's 25 grades it was then 7 points off on average, 3 too low (four old models could no longer be drawn and kept their old views). It needs its views large: on small sheets it missed what the owner saw at once.

Every few rounds, ask the owner to grade new buildings, each beside the photo with its own lot on the board. If the inspector is far off on those, train it again before going on.

A round stopped by a limit goes on where it was. Commit after every round.

| File                                            | Is                                                                                               |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `SCORES.md`                                     | every round in a line: read this first                                                           |
| `champion/`                                     | the present way of working: texts of the roles, parts and `plan.json`                            |
| `challenger/`                                   | the same with one change; `change.json` says what, why and by whom                               |
| `queue/`                                        | changes waiting for their contest: only the changed files; `builder.add.md` is added to the text |
| `roles/`                                        | inspector, teacher and librarian: they serve both versions                                       |
| `rounds/`                                       | lots, marks, faults, prices, the verdict of the teacher and its bolder ideas (`beyond`)          |
| `library.json`                                  | finished houses that new ones start from                                                         |
| `$STREET_VIEW_STORE/factory/rounds/<round>.jpg` | photo and model, champion left, challenger right                                                 |

One round is a small sample, so a lucky win is possible. A bad champion loses to a later challenger.

## Who does what in building

| Role     | Gets                                                    | Hands over                                 |
| -------- | ------------------------------------------------------- | ------------------------------------------ |
| Foreman  | a photo per building of the row, the library's pictures | example or from scratch, width, what it is |
| Surveyor | the row's photos                                        | per building the photo and four corners    |
| Builder  | the straightened fronts, an example, `parts.md`         | `trial/<house>/model.ts`                   |

Programs are their tools: `flat.sh` straightens a front to a ruler in metres and solves the camera; `look.sh` takes pictures of a model. `survey.py` and `job.py` write the jobs, `hire.ts` starts one agent and books its cost in `ledger.jsonl` in the store. Only `climb.ts` calls these.

To put a way of working in the challenger that needs a new program, add a setting to `plan.json` (and to `Plan` in `climb.ts`) that is off in the champion.

## A fair contest

When the two versions differ only in how they build, one foreman and one surveyor work for both, and both pay for it in the score (`shared` in the ledger: paid once, counted twice). In round 16 the challenger lost a house because its surveyor cut off the front door, though the contest was about window glass.
