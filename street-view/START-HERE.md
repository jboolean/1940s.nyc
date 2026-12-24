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

## Next: finish the factory

The product is the factory, not a block. The three blocks are test pieces and are not mended (see [process/decisions.md](process/decisions.md)). What the factory lacks, in this order:

1. **It cannot run itself.** The lead agent still starts every agent, writes job files by hand and puts houses in the street. It needs one command that takes a list of lots and a budget, and a role that runs the shift.
2. **It does not learn.** The librarian and the teacher have never run, so faults have been mended in houses instead of in the roles' instructions.
3. **It has no score.** Needed for each run: the share of buildings that pass the inspector the first time, the share that pass at all, cost per building, and faults by the step that caused them.
4. **It has only seen three blocks.** Test it on lots drawn at random from all of Manhattan, new ones each round. A round is: run without help, score, let the teacher change the instructions, draw new lots. The next round's score says if the change was good. Old lots are never repaired.

The factory is ready for whole blocks when the score holds on lots it has never seen, at a price the owner accepts.

How the blocks came out, what was tried and what failed is in [process/lessons.md](process/lessons.md) and [build-log](build-log/README.md). Depth and segmentation models did worse than plain questions, one depth model has a licence that forbids commercial use, and a stronger model for reading gave about the same answers at twice the price.
