# Start here

For a person or an agent who knows nothing of what came before. Everything needed is in this folder; if something is missing, that is a fault of these documents, so add it.

Read, in this order:

1. This page: where things stand, and how to set up
2. [process/decisions.md](process/decisions.md): what the owner wants, and what never to do
3. [README.md](README.md): the steps, the job sheets, the files
4. The one job sheet for your job. Not all of them

## State on 23 December 2026

**The rules are code now.** The owner asked on 23 December to encode them, to prove them on blocks 59 and 621, and then to try block 289 (Bowery, Bayard, Chrystie, Division) as a challenge.

- One conversation reads each photo once: record, walls, things, businesses (step 6). It costs about $0.11 a photo.
- Step 8b finds which wall of the map every wall in a photo is. Step 9 builds each face from all photos that show it. A face is drawn only if no photo shows it. See [process/read-walls.md](process/read-walls.md) and [process/build-fronts.md](process/build-fronts.md).
- How the blocks came out, with numbers, is in [process/lessons.md](process/lessons.md) and [build-log](build-log/README.md).
- A block is matched, built and checked in this order: 8b, 8c for the hopeless fronts, 9, `check-scene`, fixed views, walk test, speed test, page update.
- Hopeless fronts (`shownWell` under 0.3 in scene.json) may be remade by an image model, within the budget in [process/decisions.md](process/decisions.md). Block 289 uses seven such pictures. Lots 4, 8 and 10 on the Bowery have none that passed.
- Next, in this order: (00) **new way since 24 December**: buildings are modelled straight from their photos (`trial/README.md`, `process/model-from-photo.md`); 68 to 78 Perry, 367 Bleecker, 22-24 Division and 9 to 29 Bowery are modelled and listed in `houses.json`. `scene.json` of block 289 is still the old one (its other fronts are better than those of a rebuild); the models stand on the right lots all the same, with heights measured from the photos. Next on Perry Street: 56 to 66 and 80 to 86, paused on 24 December to save usage. The `.house` files are served as downloads, which visitors on a public link do not get: give them another ending before the page is shared; (0) before the next page update: `check-scene` compares what the photo readings list (marquees, awnings, bays, porches, signs, fire escapes) with what the scene really holds, and fails for each thing seen but not built; and a picture from the sidewalk, from both sides, of each thing that sticks out by 1 m or more, compared with its photo by an agent that did not build it; (1) matching whole rows of houses at once: without `knownWalls`, only 10 of 40 proven walls on 289 come out right, so 289 and part of Bleecker Street rest on one-off corrections, which does not scale; (2) flat or blurred patches where cars, people and signs were cut out; (3) fire escapes in 3D; (4) half words and signs hung twice; (5) a fresh tester.
- Update the owner's page after every round, even if faults remain, and list the faults. The owner wants to see progress.
- The learning step ([process/learn.md](process/learn.md)) is an instruction for an agent.
- Object records work ([process/objects-wanted.md](process/objects-wanted.md)).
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

Houses are built by agents: read `factory/README.md` before you build one.
