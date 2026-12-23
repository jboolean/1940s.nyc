# Job: lay out a block's streets

Turns the street lines of a block into ground that a person can walk: building lines, roads, sidewalks, the elevated railway, the houses that close each view, and the light over it all.

No model reads anything for this job. It is code, plus the few facts in `data/block-N/streets.json`. It was built by Claude Sonnet 5.6 working as an agent.

## Inputs

| Input | From |
| --- | --- |
| Street sides of each part of the block | step 4 outlines, through `src/buildings.ts` |
| Width between building lines, sidewalk, paving, what faces the block, elevated railway | the 1930 atlas, written by hand into `data/block-N/streets.json` |
| Outlines and heights across the street | the city's footprints (`facing: footprints`) |

## Outputs

`streets`, `parts` and `masses` in `data/block-N/scene.json`. The viewer draws them with `viewer/street.ts`, `ground.ts`, `bodies.ts`, `places.ts` and `light.ts`.

## Steps and commands

Run in `street-view/`, with `STREET_VIEW_STORE` set.

1. Write `data/block-N/streets.json`. Take each width from the atlas. `facing` is `row` (invented houses), `pier` (sheds) or `footprints` (real outlines).
2. `node src/9-build-scene.ts N`
3. `node src/check-scene.ts N`
4. Fix what it prints, and build again. See below.
5. `node src/12-take-views.ts N` and look at every picture. Each street is seen both ways from the middle of the road.

## Pass checks

`node src/check-scene.ts [block ...]` needs no browser, takes a few seconds, and exits 1 on any of these:

| It prints | What it usually means |
| --- | --- |
| `building … covers … of X Street` | the width of X in `streets.json` is more than the gap between the outlines. Lower it, and say so in `source` |
| `mass at … covers … of X Street` | invented houses were not filtered; every list of masses must pass through `clearOfRoads` (`src/masses.ts`) |
| `the place at … cannot be walked to` | something stands across a road |
| `… is in a wall` / `in the road` | a street object was placed wrongly (`src/streetItems.ts`) |
| `… has a photo but no front` | step 9 lost a front |

A building may run 1 m over a building line, since neither the atlas nor the lines are more exact.

By eye, in the pictures: the camera is never between walls; each street ends in houses or open sky, not bare ground; shaded brick is still brick-coloured; no crack or patch stands out twice.

## How the ground is laid

- A street side is drawn to where the next part of the block carries the same street on (`streetReach` in `src/streetPlan.ts`). Only an open end gets houses beyond the corner, for 105 m, and a row across the far end.
- A street that runs down to the river stops short of the pier line, so that the sheds stand in an unbroken row. Beyond the corners of a riverside street, the far side has sheds too.
- Asphalt uses a plain concrete grain with the wear painted over it, without a shine of its own.
- Nothing invented may stand in any street's corridor, including the stretches beyond the corners.
- The elevated railway runs down the middle of its street. It has no columns where a street crosses.
- Road wear is painted four ways for each width, so that stretches do not repeat side by side.
- Bare side walls are built in 1.2 m squares and shaded unevenly: broad damp and soot, runs from the roof, dirt at the foot. This breaks up the repeat of the brick.
- One sun, low in the west-south-west, from a photographed sky. A warm bounce light stands in for what the street and the walls opposite throw back.

## What was tried

- Rows of houses continued from every street side with only a check against other outlines. They were laid across other streets, mostly by one part of the block over the next; the camera stood between walls.
- Widths as printed on the atlas, where the traced outlines leave less. Sidewalks ran into the fronts opposite: Bleecker Street was 18 m wide against a gap of 14.5 m.
- Sky light alone. The sky picture is black below the horizon, so shaded walls turned black and blue.
- Heavy patches and long dark cracks on asphalt, and a photographed asphalt with one long crack that repeated every 3 m. Both read as a pattern, the same in every view.
- The asphalt grain with its own roughness picture: the road turned into a white sheet against the low sun.

## Known mistakes

- The streets are straight lines. The footprints beyond a West Village block are not, so a far house may be dropped where the drawn road runs a little wrong.
- Street widths are one figure for a whole side.
- The check tests places and outlines, not looks. It does not see stoops of the far side reaching into a sidewalk, or the railway's columns.
- Pier sheds are dressed like houses, with windows and shopfronts (`dressMass` in `src/9-build-scene.ts`).
- West Street is 70 m of open paving, with nothing on it.
- The sun stands at 38 degrees, higher than in January, or the side streets would lie in shade all day.

## Tokens

None at run time.
