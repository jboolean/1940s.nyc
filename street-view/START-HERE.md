# Start here

24 December 2026. For a person or an agent who knows nothing of what came before. Everything needed is in this folder; if something is missing, that is a fault of these documents, so add it.

## What it is

A walkable New York of January 1940, one tax block at a time, made from the city's 1940 tax photos. Buildings are modelled in 3D by a factory of agents, each house straight from its photo, which is then laid on the shape. Until the factory reaches a building, it is a plain grey block. Older steps make the streets and objects.

Read, in this order:

1. This page
2. [process/decisions.md](process/decisions.md): what the owner wants, and what never to do
3. [factory/README.md](factory/README.md): how the factory builds, scores itself and improves
4. [README.md](README.md): the steps and the files, for a new block
5. Only the job sheet or role for your job

## State

Three blocks: 59 (Radio Row), 289 (the Bowery) and 621 (West Village). 28 of their 145 buildings are modelled, as listed in `data/block-N/houses.json`: 16 on block 621 (all of Perry Street's side, 56 to 78 and 80 to 86, and 367 Bleecker) and 12 on block 289 (22-24 Division and 3 to 13 Bowery). None on block 59.

## How to work

- Building happens only through `factory/climb.ts`; [AGENTS.md](../AGENTS.md) says why. The lead agent runs rounds and does no role's job.
- The owner sets how much money may be spent, your own cost included. Report the score, what won and lost, the price and the picture of the round.
- The owner looks at a private page, [New York, January 1940](https://claude.ai/artifact/Ff3NUTJi13o1ttzaQEZtgY). Only the owner can open it, and also the first [feasibility report](https://claude.ai/artifact/N4gGC9unX9cxCVgpDfE53A).
- Every step worth showing goes into [build-log](build-log/README.md) with a picture. The owner may write a blog post from it.
- Commit and push after every step: a cloud machine can vanish at any time.

## Set up a new machine

All work is on the branch `claude/admiring-margulis-109993-u5ur45`. It is not in `master`.

1. Check out that branch, use Node 24, and run `npm install` and `npx playwright install chromium` in this folder. Python 3 needs Pillow.
2. Choose a folder for the store, outside the repository, and set `STREET_VIEW_STORE` to it. Set `STREET_VIEW_VIEWS` to a folder for pictures of models. There is nothing to ask the owner for.
3. Fill the store. For blocks 59, 289, 621 and 622 run step 2 (photos) and step 3 (maps), then step 10 (surfaces) once. Run `node factory/textures.ts` once: no model can be drawn without it. For block 1049 step 2 is enough. Each machine downloads a photo once and keeps it.
4. Bake the models, which are not in git: `node trial/bake.ts <name>` for each name in the `houses.json` files.
5. Check: `npm test`, `node src/check-scene.ts 621`, `node src/check-houses.ts 621`, then `npm start`.

A new step 9 moves some lamps and ash cans: the doors they kept clear of are no longer known. Keep the committed `scene.json` unless something else changes.

In a cloud session, set `NODE_USE_ENV_PROXY=1`, or every download fails with `ENOTFOUND`. The network must allow `photos.1940s.nyc`, `maptiles.1940s.nyc`, `data.cityofnewyork.us` and `dl.polyhaven.org` for these downloads, and `api.1940s.nyc` for new blocks.

**The photo database.** A cloud session cannot reach the real one yet. Ask the owner for the SQLite copy, `fourtiesnyc-production-2026-12-23.sqlite` (374 MB), keep it outside the repository, and set `STREET_VIEW_DB` to it. Step 1 then reads it, and any block can be listed in full. Do not list a block through the website's API: that finds only the lots you think of asking for. The copy has two tables, `photos` and `effective_geocodes`. Its column `owner`, for the 1980s photos, holds names of people: never export or commit it.

## Next: climb

1. Read [factory/SCORES.md](factory/SCORES.md), then run rounds of [factory/climb.ts](factory/README.md) within the money the owner has allowed.
2. Between rounds, make what the teacher asks for under `tools` in the newest `factory/rounds/*.json`, one thing at a time, as a challenger.
3. The factory is ready for whole neighborhoods when the score no longer rises and the owner accepts its quality and its price per building.

The three blocks on the page are test pieces and are not mended.

How the blocks came out, what was tried and what failed is in [process/lessons.md](process/lessons.md) and [build-log](build-log/README.md). Depth and segmentation models did worse than plain questions, one depth model has a licence that forbids commercial use, and a stronger model for reading gave about the same answers at twice the price.

**Wide photos.** About one tax photo in a hundred is wide (4 of the first 384). `src/photoStore.ts` gives it black above and below when it is stored, since every step counts places on an upright frame; the original stays in `photos/wide/`. Until round 40 such photos were squeezed, and 294-296 Grand Street got no model for it. Older readings of 289-13a count on the squeezed photo.
