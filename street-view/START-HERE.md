# Start here

For a person or an agent who knows nothing of what came before. Everything needed is in this folder; if something is missing, that is a fault of these documents, so add it.

Read, in this order:

1. This page: where things stand, and how to set up
2. [process/decisions.md](process/decisions.md): what the owner wants, and what never to do
3. [README.md](README.md): the steps, the job sheets, the files
4. The one job sheet for your job. Not all of them

## State on 23 December 2026

**Building is paused by the owner.** The next step is to rebuild blocks 621 and 59 from these sheets alone, with fresh agents, to prove that the factory works. Do not start it, or the work under "Next" in the README, before the owner says so. Improving these documents is fine.

- Blocks 621 and 59 can be walked. They were made by the **old** way: steps 6 to 9 as the code has them.
- The last test failed: the views scored 3.1 and 3.2 of 5. The walk, the scene and the speed passed. 42 building faces are drawn although a photo shows the building. The owner found the same faults: 544 and 550 Hudson Street, 122 West Street.
- The **new** way is written and tried, but no step runs it: three questions for each photo in one conversation ([process/read-walls.md](process/read-walls.md)). On 11 hard photos about 35 of 40 walls came out right. It costs about $0.11 a photo. The scripts are in [trials](trials/README.md), the answers in `data/photo-readings`.
- The learning step ([process/learn.md](process/learn.md)) is an instruction for an agent. It has not run on a whole block.
- Object records work ([process/objects-wanted.md](process/objects-wanted.md)). 21 photos of blocks 59 and 621 were not read for objects; `node src/place-objects.ts 621` lists them.
- Known before the rebuild: with the steps as they are, it would repeat the old faults of photo fronts. Items 1 to 3 under "Next" in the README (reading every wall, building true shapes, paving from the photos) have to be coded first, as its first part.
- Saving every full answer (`src/askClaude.ts`) is written but has not met a real photo yet.
- Block 1049, Columbus Circle, was read as a test of hard shapes. It is not built. It has no map data yet.
- `data/hard-photos.json` holds the test set. No script checks it; an agent compares by eye.

The owner looks at a private page, [New York, January 1940](https://claude.ai/artifact/Ff3NUTJi13o1ttzaQEZtgY). It shows the build with rich light, real street signs and sloping ground of December 23, 2026. Only the owner can open it, and also the first [feasibility report](https://claude.ai/artifact/N4gGC9unX9cxCVgpDfE53A).

Every step worth showing goes into [build-log](build-log/README.md) with a picture. The owner may write a blog post from it.

## Set up a new machine

All work is on the branch `claude/admiring-margulis-109993-u5ur45`. It is not in `master`.

1. Check out that branch, use Node 24, and run `npm install` in this folder.
2. Choose a folder for the store, outside the repository, and set `STREET_VIEW_STORE` to it. There is nothing to ask the owner for.
3. Fill it. For blocks 59, 621 and 622 run step 2 (photos) and step 3 (maps). Then once step 10 (surfaces) and step 14 (windows), then step 9 for blocks 59 and 621. For block 1049 step 2 is enough. Each machine downloads a photo once and keeps it.
4. Check: `npm test`, `node src/check-scene.ts 621`, then `npm start`.

In a cloud session, set `NODE_USE_ENV_PROXY=1`, or every download fails with `ENOTFOUND`. The network must allow `photos.1940s.nyc`, `maptiles.1940s.nyc`, `data.cityofnewyork.us` and `dl.polyhaven.org` for these downloads, and `api.1940s.nyc` for new blocks.

**The photo database.** A cloud session cannot reach the real one yet. Ask the owner for the SQLite copy, `fourtiesnyc-production-2026-12-23.sqlite` (374 MB), keep it outside the repository, and set `STREET_VIEW_DB` to it. Step 1 then reads it, and any block can be listed in full. Do not list a block through the website's API: that finds only the lots you think of asking for. The copy has two tables, `photos` and `effective_geocodes`. Its column `owner`, for the 1980s photos, holds names of people: never export or commit it.

The trials with other models also needed `huggingface.co` and its download hosts; the factory does not.

Commands run in this folder. A cloud machine can vanish at any time: commit and push after every step.

## Tried and dropped

- A depth model and a segmentation model to find what stands before a building: both did worse than plain questions with better instructions. One well-known depth model was left out because its licence forbids commercial use.
- A stronger model for reading: about the same answers at twice the price.
- Drawing cars by hand: looked like toys.
