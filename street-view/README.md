# 1940 street view

Builds a walkable New York as it stood in January 1940, one tax block at a time, from the city's 1940 tax photos. A building with a photo must match its photo. A gap may be invented, but it has to be plausible for the date and is marked `invented`.

This folder does not depend on `frontend/`, `backend/` or `edge/`.

Start here if you are adding a block. The scene rules are in [process/scene.md](process/scene.md).

## What exists

| Block | Where | State |
| --- | --- | --- |
| 621 | West Village: Hudson, Perry, W 4th and Charles, split by Bleecker | walkable; 65 buildings, 7 with a photo front |
| 59 | Radio Row: West, Dey, Greenwich and Cortlandt, split by Washington; demolished for the World Trade Center | walkable; 29 buildings, 10 with a photo front |

To walk around, once the steps below have run:

    npm start

Then open http://localhost:5940. `?block=59&lot=31` starts where the photo of that lot was taken.

| Key | Does |
| --- | --- |
| M | switches between stepping from point to point and walking freely |
| F | switches between photo fronts and drawn fronts |
| B | switches between colour and black and white; the choice is remembered |

## Before the first run

- Node 24, then `npm install`
- `psql`, and an AWS login that can read the production database settings (step 1 only)
- `claude`, logged in (steps 6 and 8)

Downloads go to `~/Library/Application Support/1940s-street-view`. Set `STREET_VIEW_STORE` to move everything, or `STREET_VIEW_PHOTOS` to move only the photos. Keep the store. Each photo is downloaded once, ever, and a second copy of the store means a second download.

## Steps

Each step takes a Manhattan tax block number. Run them in order.

| Step | Command | Done when |
| --- | --- | --- |
| 1. List the block's photos | `src/1-export-photos.sh 621` | `data/block-621/photos.json` lists them |
| 2. Download the photos | `node src/2-download-photos.ts 621` | it prints the count in the store |
| 3. Fetch the 1930 atlas and city data | `node src/3-fetch-map-sources.ts 621` | it prints the count of tiles |
| 4. Build the outlines | `node src/4-build-outlines.ts 621` | it exits without a problem list, and the check image it names lines up |
| 5. Place the photos | `node src/5-resolve-locations.ts 621` | no photo is `UNRESOLVED` |
| 6. Read the photos | `node src/6-read-photos.ts 621` | no photo is listed as having no valid reading |
| 7. Build the records | `node src/7-build-records.ts 621` | it prints one record per photographed lot |
| 8. Measure the fronts | `node src/8-measure-fronts.ts 621 73 74` | it prints a line for each lot; leave the lots out to do the whole block |
| 9. Build the scene | `node src/9-build-scene.ts 621` | it prints how much of each photo front is photo |
| 10. Make the street surfaces | `node src/10-make-surfaces.ts` | it prints the count; needs the fronts named in `data/surfaces.json` |
| 11. Compare with the photos | `node src/11-compare.ts 621 73` | it prints the pictures: photo, drawn, photo front |

Step 4 usually fails the first time on a new block. It lists the lots that need tracing. Follow [process/trace-atlas.md](process/trace-atlas.md), then run it again.

Before step 7, write `corrections.json` for the block, and before step 9 `streets.json`. Copy the ones of block 59; they hold the few facts that no source gives.

Steps 6 and 8 use a model. Their job sheets are [process/read-photo.md](process/read-photo.md) and [process/measure-front.md](process/measure-front.md). A finished building costs about 14,900 tokens: 6,800 to read and 8,100 to measure. `node src/report-usage.ts` shows the tokens used so far.

After any change to what the viewer draws, run `node src/check-speed.ts`. [process/keep-it-fast.md](process/keep-it-fast.md) has the limits and what to do above them.

## If a run stops

Run the same step again. Every step skips what it has:

- a stored download is never requested again
- a photo with a valid saved reading is never read again

If a download step says a `.part` file exists, another run is active or one crashed during that download. Check that nothing is running, then delete the `.part` file it names.

If a usage limit stops step 6 or 8, the finished answers are already saved.

## Where the work stands

Done:

- All 101 photographed fronts of blocks 59 and 621 and the odd side of Perry Street (block 622) are measured. Every one was checked by eye against its photo.
- `corrections.json` names the right house for each lot where the reader took a neighbour, or two houses as one. Seven records described the wrong house or had a neighbour's stoop: block 621 lots 19, 21, 30, 46, 47 and 54, and block 622 lot 161. Lots 55 (block 621) and 61 (block 622) were read again to be sure.
- The viewer has a photographed sky, sun, soft shadows, haze, worn roads and sidewalks, drawn fronts in full 3D, and one 3D object in place of each photographed stoop, fence and fire escape.
- Cars are off: `SHOW_VEHICLES` in `viewer/street.ts`. Their places stay in `scene.json`, for when there are period models.

Next, in this order:

1. Look at Perry Street after the rebuild, from the two benchmark views: `?block=621&eye=3.6,1.7,-41.5&toward=33,2.3,-49.5&fov=60` and `?block=621&eye=26.5,1.6,-44.2&toward=30.6,3.4,-36&fov=60`. Check the mended walls behind fire escapes and fences, and the brightness of the shaded side.
2. Add the fixed set of views with one command, and the automatic checks on every scene build.
3. Give block 59 lots 5 and 7, one garage, the same height, and build block 621 lot 1 as an open filling station.
4. Write `geocodes.json` for each block, the job sheets, and the rest of this documentation.

Photos marked before street items were asked for could be read again for them: about 19 calls and 115,000 tokens. That has not been approved or run.

## Files

| Path | Contents |
| --- | --- |
| `data/block-N/photos.json` | database export |
| `data/block-N/atlas-trace.json` | corners traced from the atlas, by a model or a person |
| `data/block-N/outlines.json` | GeoJSON, one building outline per lot, with its source |
| `data/block-N/locations.json` | where each photo belongs, and why |
| `data/block-N/records/LOT.json` | one building record; the format is `BuildingRecord` in `src/schema.ts` |
| `data/block-N/corrections.json` | facts about single lots that the sources get wrong, each with a reason |
| `data/block-N/streets.json` | street widths, paving and what stands opposite |
| `data/block-N/fronts/LOT.json` | a measured front: camera position, edges, windows, signs |
| `data/block-N/scene.json` | what the browser loads |
| `data/front-marks/`, `data/front-layouts/` | raw answers from step 8 |
| `data/readings/` | raw answers from step 6, by prompt version, model, photo width and effort |
| `data/truth.json` | 20 labelled photos for comparing models; labelled by an AI, not a person |
| `data/usage.jsonl` | tokens for each model call |

## Limits

- Manhattan only.
- Step 4 aligns the atlas to buildings that still stand. Where none do, as on block 59, the atlas is used where it lies and may be about 4 m out as a whole.
- Buildings across the outer streets are invented. On block 621 their outlines and heights are real.
- A lot recorded as one solid building may have had an open yard, as the filling station on block 621, lot 1 did.
- Today's footprints can include rear extensions built after 1940.

## Checks

`npm test`, `npm run typecheck`, `npm run lint`
