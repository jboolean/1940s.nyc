# Start here

24 December 2026. For a person or an agent who knows nothing of what came before. Everything needed is in this folder; if something is missing, that is a fault of these documents, so add it.

## What it is

A walkable New York of January 1940, one tax block at a time, made from the city's 1940 tax photos. Buildings are modelled in 3D by a factory of agents, each house straight from its photo, which is then laid on the shape. Until the factory reaches a building, it is a plain box wearing its photo, made by the older steps, which also make the streets and objects.

Read, in this order:

1. This page
2. [process/decisions.md](process/decisions.md): what the owner wants, and what never to do
3. [factory/README.md](factory/README.md): how buildings are made, step by step
4. [README.md](README.md): the older steps and the files, for a new block
5. Only the job sheet or role for your job

## State

Three blocks: 59 (Radio Row), 289 (the Bowery) and 621 (West Village). 28 of their 145 buildings are modelled, as listed in `data/block-N/houses.json`: 16 on block 621 (all of Perry Street's side, 56 to 78 and 80 to 86, and 367 Bleecker) and 12 on block 289 (22-24 Division and 3 to 13 Bowery). None on block 59.

## How to work

- The lead agent runs the factory and does none of its jobs: it changes rules and tools, sets the price before each batch (its own cost included) and shows results.
- Show the owner every round worth judging, with its faults and its cost, then wait. Do not change the way of working while the owner is judging it.
- The owner looks at a private page, [New York, January 1940](https://claude.ai/artifact/Ff3NUTJi13o1ttzaQEZtgY). Only the owner can open it, and also the first [feasibility report](https://claude.ai/artifact/N4gGC9unX9cxCVgpDfE53A).
- Every step worth showing goes into [build-log](build-log/README.md) with a picture. The owner may write a blog post from it.
- Commit and push after every step: a cloud machine can vanish at any time.

## Set up a new machine

All work is on the branch `claude/admiring-margulis-109993-u5ur45`. It is not in `master`.

1. Check out that branch, use Node 24, and run `npm install` and `npx playwright install chromium` in this folder. Python 3 needs Pillow.
2. Choose a folder for the store, outside the repository, and set `STREET_VIEW_STORE` to it. Set `STREET_VIEW_VIEWS` to a folder for pictures of models. There is nothing to ask the owner for.
3. Fill the store. For blocks 59, 289, 621 and 622 run step 2 (photos) and step 3 (maps). Then step 10 (surfaces) and step 14 (windows) once, then step 9 for blocks 59 and 621. For block 1049 step 2 is enough. Each machine downloads a photo once and keeps it.
4. Bake the models, which are not in git: `node trial/bake.ts <name>` for each name in the `houses.json` files.
5. Check: `npm test`, `node src/check-scene.ts 621`, `node src/check-houses.ts 621`, then `npm start`.

Do not run step 9 for block 289: its `scene.json` is better in its other fronts than a rebuild would be.

In a cloud session, set `NODE_USE_ENV_PROXY=1`, or every download fails with `ENOTFOUND`. The network must allow `photos.1940s.nyc`, `maptiles.1940s.nyc`, `data.cityofnewyork.us` and `dl.polyhaven.org` for these downloads, and `api.1940s.nyc` for new blocks.

**The photo database.** A cloud session cannot reach the real one yet. Ask the owner for the SQLite copy, `fourtiesnyc-production-2026-12-23.sqlite` (374 MB), keep it outside the repository, and set `STREET_VIEW_DB` to it. Step 1 then reads it, and any block can be listed in full. Do not list a block through the website's API: that finds only the lots you think of asking for. The copy has two tables, `photos` and `effective_geocodes`. Its column `owner`, for the 1980s photos, holds names of people: never export or commit it.

## Next

1. Show the owner Perry Street and ask what still looks wrong. Houses built before the surveyor may still be out of line where their photo is steep; redo those with the factory.
2. Photographic controls for the black and white picture, and markers where recorded street objects will go (both asked for by the owner).
3. The next row of the factory. The librarian and the teacher have not run yet.
4. For the older steps: matching whole rows of houses to their walls at once (without `knownWalls` only 10 of 40 proven walls on 289 come out right); `check-scene` should fail for what the readings saw but the scene lacks; [process/objects-wanted.md](process/objects-wanted.md).

## Known faults

- 56 Perry: in the street, bricks show through its left column of windows, because the kept West 4th Street front stands behind the model. A grey strip stands at that corner.
- 117 buildings are still in the old style.
- Inspectors found at 80-82 and 56 Perry: smeared stone round doors, plain grey strips seen from the side, iron stairs painted behind the modelled ones, windows as identical panels.
- The `.house` files are served as downloads, which visitors on a public link do not get: give them another ending before the page is shared.
- Plain buildings: flat or blurred patches where cars, people and signs were cut out; half words and signs hung twice. Lots 4, 8 and 10 on the Bowery have no restored picture that passed (they are modelled now).

How the blocks came out, what was tried and what failed is in [process/lessons.md](process/lessons.md) and [build-log](build-log/README.md). Depth and segmentation models did worse than plain questions, one depth model has a licence that forbids commercial use, and a stronger model for reading gave about the same answers at twice the price.
