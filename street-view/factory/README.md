# The factory

A set of agents, each with one job and a short life. Programs are their tools. Every agent that judges a building has the photo itself before it, never a description of it.

## A round: the factory by itself

    export STREET_VIEW_STORE=… STREET_VIEW_DB=…
    node factory/run.ts <round> --lots 6 --budget 5

`run.ts` draws lots at random from all of Manhattan, never a block it has seen, and takes them through foreman, surveyor, builder and inspector, two at a time. Then it scores the round, the teacher rewrites the roles, and the librarian adds to the library. Money for the teacher is kept back, so a round always ends with its lesson. Run it again with the same name to go on after a stop.

- `rounds/<round>.json`: the lots, what came of each, the faults and the score
- `lessons.json`: what the teacher changed and why, and under "tool" what only a change to a program can solve: that is the lead agent's work between rounds
- `$STREET_VIEW_STORE/factory/rounds/<round>.jpg`: every house beside its photo

The teacher may not change the inspector, who sets the standard. A house that fails is not repaired. Commit after each round.

## The roles

| Role                            | Gets                                                    | Hands over                         | Model               | Typical price      | Cap to give |
| ------------------------------- | ------------------------------------------------------- | ---------------------------------- | ------------------- | ------------------ | ----------- |
| [Foreman](roles/foreman.md)     | a photo per lot of a row, the library's sheet           | example or from scratch, per lot   | Sonnet              | $0.12 for 9 houses | 0.25        |
| [Surveyor](roles/surveyor.md)   | every photo that shows the building                     | photo, four corners, via `flat.sh` | Sonnet              | $0.09 to 0.20      | 0.35        |
| [Builder](roles/builder.md)     | the straightened front, an example, `parts.md`          | `trial/<house>/model.ts`           | Sonnet (adjusting)  | $0.25 to 0.34      | 0.45        |
|                                 |                                                         |                                    | Opus (from scratch) | about $0.70        | 1.00        |
| [Inspector](roles/inspector.md) | photo, straightened front, model; never a builder of it | pass, or at most five faults       | Sonnet              | $0.05 a house      | 0.15        |
| [Librarian](roles/librarian.md) | pictures of passed houses and of the library            | what to add to `library.json`      | Sonnet              | not yet run        | 0.15        |
| [Teacher](roles/teacher.md)     | the builders' role file and the inspectors' faults      | a better role file                 | Sonnet              | not yet run        | 0.30        |

The lead agent does none of these jobs. It changes rules and tools, sets the price before each batch (its own cost included) and shows the results. At most two agents run at a time.

## Set up

Set up the machine as [START-HERE.md](../START-HERE.md) says. Run everything from `street-view/`. `claude` must be logged in. Python needs Pillow. `look.sh` and `bake.ts` need a browser: `npx playwright install chromium`.

| Variable            | Is                                                                |
| ------------------- | ----------------------------------------------------------------- |
| `STREET_VIEW_STORE` | folder outside the repository with photos, baked houses, jobs     |
| `STREET_VIEW_VIEWS` | folder for the pictures of models                                 |
| `FACTORY_BATCH`     | a name for this batch, under which money is counted               |
| `FACTORY_BUDGET`    | the most all agents of the batch may cost, in dollars; unset is 0 |

In the store, under `factory/`: `jobs/<job>.json` (a job is `{task, images}`), `done/<role>-<job>.txt` (the answer) and `.jsonl` (the whole run), `flat/<house>*` (straightened fronts), `ledger.jsonl` (every agent's cost).

`node factory/hire.ts <role> <job> --cap <dollars> [--model opus] [--effort low]` starts one agent. It refuses if the cap does not fit in what is left of the budget.

## A whole row, step by step

From before `run.ts`, for putting houses in a street.

A new block first needs steps 1 to 7 and 9 of [README.md](../README.md): photos, maps, readings, streets, objects and the plain blocks. Front ids are in `data/block-N/scene.json`.

A house is named `b<block>-<lot>`. Photo ids are in `data/block-N/photos.json`; take the photos of the building's own lot and of the lots up to four to each side, and round the corner.

1. Price the batch and tell the owner. Then:

       export FACTORY_BATCH=perry-3 FACTORY_BUDGET=3

2. Foreman, once a row. The text gives the street, the lots from left to right as seen from the street, their widths, and which to hand out.

       python3 factory/survey.py --foreman perry-3 "<the text>" <photo id>...
       node factory/hire.ts foreman perry-3 --cap 0.25

3. Surveyor, once a house. It runs `sh factory/flat.sh <house> <photo id> <width> "u,v u,v u,v u,v" [height]` itself, which straightens the front to a ruler in metres and solves the camera.

       python3 factory/survey.py b621-44 "80-82 Perry Street, block 621 lot 44" 12.45 "wide brick tenement, five floors" <photo id>...
       node factory/hire.ts surveyor b621-44-survey --cap 0.3

4. Builder. `job.py <house> <example> <adjust|scratch|repair> "<what the foreman said>"` writes the job. For `scratch` the example only shows the form of the file; for `repair` it is the house's own draft.

       python3 factory/job.py b621-44 b621-56 scratch "<what>"
       node factory/hire.ts builder b621-44 --cap 1 --model opus
       node factory/hire.ts builder b621-43 --cap 0.45          # adjusting

   The builder looks with `sh factory/look.sh <house>`: the picture is `$STREET_VIEW_VIEWS/<house>.jpg`.

5. Inspector, another agent than the builder. Two or three houses in a job.

       python3 factory/survey.py --inspect perry-3-check "Look hardest for pieces of window beside a window." b621-44 b621-58
       node factory/hire.ts inspector perry-3-check --cap 0.15

6. Repair, at most once, for a house that failed: `python3 factory/job.py <house> <house> repair "<the inspector's faults>"`, then a builder.

7. Put it in the street (see [process/model-from-photo.md](../process/model-from-photo.md)):

       node trial/bake.ts b621-44
       # add { "model": "b621-44", "fronts": ["621-44-perry"] } to data/block-621/houses.json
       node src/check-houses.ts 621

   Commit the model and `houses.json`. The baked files stay in the store.

8. Librarian, when houses have passed, and teacher, once a block. Write their job files by hand: `{"task": "...", "images": [...]}` in `factory/jobs/`. The librarian gets the passed houses' pictures and `factory/img/library.jpg`, with the `is` lines of `library.json`. The teacher gets `roles/builder.md` and the faults from `done/inspector-*.txt`. Check their answers into `library.json` and `roles/`.

`library.json` lists the examples: what each is and which file holds its shape. Their pictures are in the store (`library/<name>.jpg`), as they are made from photos; `survey.py` makes a missing one from the last `look.sh` of that house, so run that first on a new machine. Only shapes are reused; every house wears its own photo.
