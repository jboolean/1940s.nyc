# 1940 street view

Builds a walkable New York as it stood in January 1940, one tax block at a time, from the city's 1940 tax photos. A building with a photo must match its photo. Buildings are modelled one by one by [the factory](factory/README.md); the steps below make the streets, the objects and the plain buildings, which stand until the factory reaches them. A gap may be invented, but it has to be plausible for the date and is marked `invented`.

This folder does not depend on `frontend/`, `backend/` or `edge/`.

New here? Read [START-HERE.md](START-HERE.md) first: the state of the work, how to set up a machine, and what the owner decided. The scene rules are in [process/scene.md](process/scene.md).

## What exists

| Block | Where                                                                                                     | State                             |
| ----- | --------------------------------------------------------------------------------------------------------- | --------------------------------- |
| 621   | West Village: Hudson, Perry, W 4th and Charles, split by Bleecker                                         | walkable                          |
| 59    | Radio Row: West, Dey, Greenwich and Cortlandt, split by Washington; demolished for the World Trade Center | walkable                          |
| 289   | The Bowery: Bowery, Bayard, Chrystie and Division, with two elevated railways                             | walkable, weak on the Bowery side |

Block 1049, Columbus Circle, was read as a test of hard shapes. It is not built and has no map data yet.

To walk around, once the steps below have run:

    npm start

Then open http://localhost:5940. `?block=59&lot=31` starts where the photo of that lot was taken.

| Key | Does                                                                  |
| --- | --------------------------------------------------------------------- |
| M   | switches between stepping from point to point and walking freely      |
| F   | switches between photo fronts and drawn fronts                        |
| B   | switches between black and white and colour; the choice is remembered |
| I   | opens the darkroom: colour mix for black and white, tone, levels      |
| K   | shows or hides the markers of recorded street objects                 |

## Before the first run

- Node 24, then `npm install`
- For step 1 only: `psql` and an AWS login that can read the production database settings, or a SQLite copy of the database, named in `STREET_VIEW_DB`
- `claude`, logged in (steps 6 and 8) and up to date. The code asks for `sonnet`, which means the newest one that the installed version knows, so an old version reads photos with an older model. `data/usage.jsonl` shows which model answered

Downloads go to `~/Library/Application Support/1940s-street-view`. Set `STREET_VIEW_STORE` to move everything, or `STREET_VIEW_PHOTOS` to move only the photos. Each machine downloads a photo once and keeps it. Never commit photos: the originals are safe in S3.

## Steps

Each step takes a Manhattan tax block number. Run them in order. The fronts of steps 8, 8c and 9 are the plain buildings until the factory reaches them.

| Step                                  | Command                                                   | Done when                                                               |
| ------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------- |
| 1. List the block's photos            | `src/1-export-photos.sh 621`                              | `data/block-621/photos.json` lists them                                 |
| 2. Download the photos                | `node src/2-download-photos.ts 621`                       | it prints the count in the store                                        |
| 3. Fetch the 1930 atlas and city data | `node src/3-fetch-map-sources.ts 621`                     | it prints the count of tiles                                            |
| 4. Build the outlines                 | `node src/4-build-outlines.ts 621`                        | it exits without a problem list, and the check image it names lines up  |
| 5. Place the photos                   | `node src/5-resolve-locations.ts 621`                     | no photo is `UNRESOLVED`                                                |
| 6. Read the photos                    | `node src/6-read-photos.ts 621`                           | no photo is listed as having no valid reading                           |
| 7. Build the records                  | `node src/7-build-records.ts 621`                         | it prints one record per photographed lot                               |
| 8. Measure the fronts (optional)      | `node src/8-measure-fronts.ts 621 73 74`                  | it prints a line for each lot; leave the lots out to do the whole block |
| 8b. Find every wall on the map        | `node src/8b-find-walls.ts 621`                           | it prints how many street fronts the photos show                        |
| 8c. Make the hopeless fronts anew     | `node src/8c-restore-fronts.ts 289 <front ids> --limit 4` | each front is accepted or says why not. Costs money                     |
| 9. Build the scene                    | `node src/9-build-scene.ts 621`                           | it prints how much of each photo front is photo                         |
| 10. Make the street surfaces          | `node src/10-make-surfaces.ts`                            | it prints the count; sources and licenses are in `data/materials.json`  |
| 11. Compare with the photos           | `node src/11-compare.ts 621 73`                           | it prints the pictures: photo, drawn, photo front                       |
| 12. Take the fixed views              | `node src/12-take-views.ts 621`                           | it prints a picture for each view                                       |
| 13. Test the walk                     | `node src/13-walk.ts 621`                                 | it exits without a failed check                                         |
| 14. Cut the stock of windows          | `node src/14-make-window-stock.ts`                        | once for all blocks; needed before step 9 on a new store                |
| 15. Pack the site                     | `node src/15-build-site.ts FOLDER`                        | it prints the count; the folder can go on any web host                  |

To place the street objects again without step 9, run `node src/place-objects.ts 621`. `node src/objects-db.ts` shows what is wanted; see [process/objects-wanted.md](process/objects-wanted.md).

After every step 9, run `node src/check-scene.ts`. It takes seconds and exits 1 on a problem.

Step 4 usually fails the first time on a new block. It lists the lots that need tracing. Follow [process/trace-atlas.md](process/trace-atlas.md), then run it again.

Before step 7, write `corrections.json` for the block if a source is wrong. It also names a side of the block (`sideStreets`) that no photo's address names. Before step 9 write `streets.json`, sometimes `heights.json` ([process/lay-out-streets.md](process/lay-out-streets.md)), and `street-signs.json` ([process/street-signs.md](process/street-signs.md)). Copy the ones of block 59; they hold the few facts that no source gives.

A block is matched, built and checked in this order: 8b, 8c for the hopeless fronts, 9, `check-scene`, fixed views, walk test, speed test, page update. Reading a photo in one conversation (step 6) costs about $0.11. Fronts with `shownWell` under 0.3 in `scene.json` may be made anew by an image model, within the budget in [process/decisions.md](process/decisions.md); block 289 uses seven such pictures.

Steps 6 and 8 use a model. Their job sheets are [process/read-photo.md](process/read-photo.md) and [process/measure-front.md](process/measure-front.md). A finished building costs about 14,900 tokens: 6,800 to read and 8,100 to measure. `node src/report-usage.ts` shows the tokens used so far. To see which agents worked when, on which model and at what list price, see [process/see-the-work.md](process/see-the-work.md).

`node src/check-speed.ts` is slow and heavy. Run it once when a block is finished, or after a change that adds a lot to draw, not after every change. [process/keep-it-fast.md](process/keep-it-fast.md) has the limits and what to do above them.

## If a run stops

Run the same step again. Every step skips what it has:

- a stored download is never requested again
- a photo with a valid saved reading is never read again

If a download step says a `.part` file exists, another run is active or one crashed during that download. Check that nothing is running, then delete the `.part` file it names.

If a usage limit stops step 6 or 8, the finished answers are already saved.

## Job sheets

A block passes through these jobs. Each sheet is meant for an agent with no context, and several can work side by side if each keeps to its own files.

| Job                                               | Sheet                                                  |
| ------------------------------------------------- | ------------------------------------------------------ |
| Trace the atlas                                   | [trace-atlas.md](process/trace-atlas.md)               |
| Read the photos                                   | [read-photo.md](process/read-photo.md)                 |
| Read every wall, thing and business in a photo    | [read-walls.md](process/read-walls.md)                 |
| Measure the fronts                                | [measure-front.md](process/measure-front.md)           |
| Build the photo fronts                            | [build-fronts.md](process/build-fronts.md)             |
| Model a building from its photo (the factory)     | [factory/README.md](factory/README.md)                 |
| Put a building modelled from its photo in place   | [model-from-photo.md](process/model-from-photo.md)     |
| Draw fronts, shops and invented buildings         | [draw-fronts.md](process/draw-fronts.md)               |
| Lay out the streets                               | [lay-out-streets.md](process/lay-out-streets.md)       |
| Light and colour on photo walls (planned)         | [light-and-colour.md](process/light-and-colour.md)     |
| Street objects                                    | [street-accessories.md](process/street-accessories.md) |
| Vehicle models                                    | [vehicle-models.md](process/vehicle-models.md)         |
| Keep it fast                                      | [keep-it-fast.md](process/keep-it-fast.md)             |
| Test the block, by an agent that built none of it | [test-block.md](process/test-block.md)                 |
| Learn from the block, at the end of each one      | [learn.md](process/learn.md)                           |

[Keep everything](process/keep-everything.md): save every answer whole, mark what is not used instead of deleting it, and push after every step.

[Sources](process/sources.md): every source goes into `data/sources.json` before it is used, for a credits page and so that others can fetch it again.

The order that worked: street layout and photo fronts first, then drawn fronts and street objects, then speed, then the test. Send the tester's list back to the job that owns each fault, and test again with a fresh tester. Last comes [learn.md](process/learn.md): a block is not finished before its lessons are written down and proved.

## Where the work stands

See [START-HERE.md](START-HERE.md).

Vehicles are off: `SHOW_VEHICLES` in `viewer/street.ts`. Their places stay in `scene.json` until models are chosen.

Still open in these steps:

1. Fix step 7: a second run on block 622 restyles its lots without photos as brownstones, so their records were put back by hand.
2. Go on with [process/objects-wanted.md](process/objects-wanted.md), trees first: read the 21 photos that were not read for objects, and place what is waiting. The owner decides what to build and what to buy.
3. Write `geocodes.json` for each block: old location, new location, distance and confidence. Nothing goes into the database without approval.
4. Run a new neighborhood with fresh agents, from these sheets alone, and measure the tokens per block.

## Files

| Path                                       | Contents                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------- |
| `data/block-N/photos.json`                 | database export                                                           |
| `data/block-N/atlas-trace.json`            | corners traced from the atlas, by a model or a person                     |
| `data/block-N/outlines.json`               | GeoJSON, one building outline per lot, with its source                    |
| `data/block-N/locations.json`              | where each photo belongs, and why                                         |
| `data/block-N/records/LOT.json`            | one building record; the format is `BuildingRecord` in `src/schema.ts`    |
| `data/block-N/corrections.json`            | facts about single lots that the sources get wrong, each with a reason    |
| `data/block-N/streets.json`                | street widths, paving and what stands opposite                            |
| `data/block-N/heights.json`                | street heights from the 1930 atlas, only where the ground has changed     |
| `data/block-N/fronts/LOT.json`             | a measured front: camera position, edges, windows, signs                  |
| `data/block-N/scene.json`                  | what the browser loads                                                    |
| `data/block-N/houses.json`                 | which modelled houses stand on which fronts                               |
| `trial/<house>/model.ts`                   | the shape of a modelled house                                             |
| `data/front-marks/`, `data/front-layouts/` | raw answers from step 8                                                   |
| `data/readings/`                           | raw answers from step 6, by prompt version, model, photo width and effort |
| `data/truth.json`                          | 20 labelled photos for comparing models; labelled by an AI, not a person  |
| `data/usage.jsonl`                         | tokens for each model call                                                |
| `data/block-N/sightings.jsonl`             | every object seen in a photo, and what became of it                       |
| `data/block-N/placements.jsonl`            | every object on the map, and who decided                                  |
| `data/object-types.json`                   | types of objects, in the order to make them                               |
| `data/answers/`                            | every model answer, word for word                                         |
| `data/photo-readings/`                     | answers from the trials of the new questions                              |
| `data/hard-photos.json`                    | the test set for changes of prompts                                       |

## Limits

- Manhattan only.
- Step 4 aligns the atlas to buildings that still stand. Where none do, as on block 59, the atlas is used where it lies and may be about 4 m out as a whole.
- Buildings across the outer streets are invented. On block 621 their outlines and heights are real.
- A lot recorded as one solid building may have had an open yard, as the filling station on block 621, lot 1 did.
- Today's footprints can include rear extensions built after 1940.

## Checks

`npm test`, `npm run typecheck`, `npm run lint`
