# Job: lay out a block's streets

Turns the street lines of a block into ground that a person can walk: building lines, roads, sidewalks, the elevated railway, the houses that close each view, and the light over it all.

No model reads anything for this job. It is code, plus the few facts in `data/block-N/streets.json`. It was built by Claude Sonnet 5.6 working as an agent.

## Inputs

| Input                                                                                  | From                                                             |
| -------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Street sides of each part of the block                                                 | step 4 outlines, through `src/buildings.ts`                      |
| Width between building lines, sidewalk, paving, what faces the block, elevated railway | the 1930 atlas, written by hand into `data/block-N/streets.json` |
| Outlines and heights across the street                                                 | the city's footprints (`facing: footprints`)                     |
| Heights of the ground                                                                  | the city's elevation points, from step 3, or `heights.json`      |

## Outputs

`ground`, `streets`, `parts` and `masses` in `data/block-N/scene.json`. The viewer draws them with `viewer/street.ts`, `ground.ts`, `bodies.ts`, `places.ts` and `light.ts`.

## Steps and commands

Run in `street-view/`, with `STREET_VIEW_STORE` set.

1. Write `data/block-N/streets.json`. Take each width from the atlas, and the paving from the photos, never by guess: see "Paving" in [read-walls.md](read-walls.md). Hudson Street on block 621 is stone block in the photos but asphalt in the file. `facing` is `row` (invented houses), `pier` (sheds) `footprints` (real outlines) or `open` (a square, with nothing on it).
2. `node src/9-build-scene.ts N`
3. `node src/check-scene.ts N`
4. Fix what it prints, and build again. See below.
5. `node src/12-take-views.ts N` and look at every picture. Each street is seen both ways from the middle of the road.

## Pass checks

`node src/check-scene.ts [block ...]` needs no browser, takes a few seconds, and exits 1 on any of these:

| It prints                                                       | What it usually means                                                                                                                                                                               |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `building … covers … of X Street`                               | the width of X in `streets.json` is more than the gap between the outlines. Lower it, and say so in `source`                                                                                        |
| `… is too steep` / `stands … m off the sidewalk`                | a wrong height, or a building on a real hill that needs a stepped foot                                                                                                                              |
| `mass at … covers … of X Street`                                | invented houses were not filtered; every list of masses must pass through `clearOfRoads` (`src/masses.ts`)                                                                                          |
| `the place at … cannot be walked to`                            | something stands across a road                                                                                                                                                                      |
| `… is in a wall` / `in the road`                                | a street object was placed wrongly (`src/streetItems.ts`)                                                                                                                                           |
| `… has a photo but no front`                                    | step 9 lost a front                                                                                                                                                                                 |
| `the camera of … does not stand clear` / `cannot see its front` | a photo camera is in a wall, stoop or fence, or a building is in its way (`src/photoCamera.ts`)                                                                                                     |
| `front … stands free of its building`                           | a front is more than `FRONT_DEPTH` (1.4 m, `src/streetPlan.ts`) before its outline, so the body cannot close behind it; fix its place or the outline                                                |
| `a … m gap in the row on X Street`                              | sky shows between two houses: under 1 m on the block, under 8 m in the invented rows that close a view. Usual cause: two sets of invented masses overlap and one is dropped whole (`src/masses.ts`) |

A building may run 1 m over a building line, since neither the atlas nor the lines are more exact.

By eye, in the pictures: the camera is never between walls; each street ends in houses or open sky, not bare ground; shaded brick is still brick-coloured; no crack or patch stands out twice.

## How a front is closed

`viewer/bodies.ts` gives every front, over whatever the outline does: a brick return at each end running `FRONT_DEPTH` back, a parapet 0.35 m thick along the top, and a strip of roof behind it. A wall of the outline on a front's line is built where no front stands before it. `findSlits` (`src/streetPlan.ts`) puts a dark wall in any slot of 0.05 to 1.2 m between neighbouring fronts.

## How the ground is laid

- A street side is drawn to where the next part of the block carries the same street on (`streetReach` in `src/streetPlan.ts`). Only an open end gets houses beyond the corner, for 105 m, and a row across the far end.
- A street that runs down to the river stops short of the pier line. Beyond the corners of a riverside street, the far side has sheds too, each with a slip of water beside it.
- Asphalt uses a plain concrete grain with the wear painted over it, without a shine of its own.
- Nothing invented may stand in any street's corridor, including the stretches beyond the corners.
- The elevated railway runs down the middle of its street. It has no columns where a street crosses.
- Road wear is painted four ways for each width, so that stretches do not repeat side by side. From the winter tax photos (621 lots 16, 42, 67, 73; 59 lots 1 to 7): an oily strip down each lane with two wheel tracks beside it, ragged repairs, tar seams (asphalt only), square iron plates, grit, black gutters with a few brown leaves. No snow or slush: the scene is dry.
- A road over 30 m wide has as many lanes as fit and several rows of manholes; over 40 m, lamps every 18 m along both curbs.
- The row that closes the far end of a street is cut into houses 7 to 24 m wide, 12 to 27 m high with a tower of 40 m now and then, some set back (`CAP` in `src/masses.ts`), so that it does not read as one block.
- Bare side walls are always brick, whatever the front is made of. They are built in 1.6 m squares and shaded unevenly: broad damp and soot, runs from the roof, dirt at the foot. This breaks up the repeat of the brick.
- One sun, low in the west-south-west, from a photographed sky. A warm bounce light stands in for what the street and the walls opposite throw back.

## How the ground slopes

Step 9 lays the ground (`src/layGround.ts`) as a grid of heights, 10 m apart. `node src/lay-ground.ts N` does this alone on a finished block.

- Usual case: the city's [elevation points](https://data.cityofnewyork.us/d/9uxf-ng6q), which step 3 fetches. Nothing to do by hand. A smooth sheet is laid through the spots on the ground; it prints how far it passes them by. Over 0.5 m, look for a wrong spot.
- **Check whether the ground is still that of 1940.** The 1930 atlas prints the height of the street at many crossings, in feet and inches (`23.11` is 23 feet 11 inches). Compare three or four with the city's points. On block 621 they agree within about 2 feet. On block 59 today's ground is 5 to 10 feet higher, since the World Trade Center was built.
- If they differ by more than 3 feet, write `data/block-N/heights.json` from the atlas. Copy the one of block 59. Mark points that you add yourself `assumed`. Where that file exists, the city's points are not used.

Streets, sidewalks, painted wear, the elevated railway and the dark walls in slots bend with the ground (`ALONG_GROUND` in `viewer/still.ts`). Each building stands level, at the height of the street before the middle of its fronts. Its foundation shows where the street falls away (`viewer/footing.ts`). Street objects stand at the height of their own spot. In the address, `eye` and `toward` count from the ground below each.

## What was tried

- Rows of houses continued from every street side with only a check against other outlines. They were laid across other streets, mostly by one part of the block over the next; the camera stood between walls.
- Widths as printed on the atlas, where the traced outlines leave less. Sidewalks ran into the fronts opposite: Bleecker Street was 18 m wide against a gap of 14.5 m.
- Sky light alone. The sky picture is black below the horizon, so shaded walls turned black and blue.
- Heavy patches and long dark cracks on asphalt, and a photographed asphalt with one long crack that repeated every 3 m. Both read as a pattern, the same in every view.
- The asphalt grain with its own roughness picture: the road turned into a white sheet against the low sun.
- Round pale blotches on the road: they read as lamplight. Use only ragged shapes (`patch` in `ground.ts`).
- Strong pale repairs: they looked like sheets of card laid on the road.
- The canvas's `context.filter = blur()` for soft edges: a few thousand uses hang the page before the first frame, and the pictures only time out.
- Party walls only, with fronts hung before them: black boxes behind windows, fins above roofs and lines of sun on shaded roads wherever an outline jogs back from its front.

- Faint warm greys in the painted wear. A canvas rounds each color after multiplying it by its strength, so they came out as green and pink blotches. Faint wear is now painted in plain grey, and `WARMTH` in `ground.ts` tints it all.
- Fronts placed with the street's normal. It is up to 1.6 degrees off square to the wall, which turned each front a little off its line and opened white slits. `frontMatrix` now works from the wall itself.
- A closing wall at the end of each front at a corner. It stood right behind the windows of the front round the corner, so they looked bricked up.

## Known mistakes

- The streets are straight lines. The footprints beyond a West Village block are not, so a far house may be dropped where the drawn road runs a little wrong.
- Street widths are one figure for a whole side.
- The check tests places and outlines, not looks. It does not see stoops of the far side reaching into a sidewalk, or the railway's columns.
- A shop or door at the low end of a wide building stands a step above the sidewalk. In 1940 floors often followed the slope.
- Pier numbers are invented; the 1930 atlas picture stops short of the piers. See [draw-fronts.md](draw-fronts.md).
- West Street is 60 m from the block to the bulkhead line on the atlas. A road over 40 m wide gets a darker paved middle, and flagged crossings at its ends (`viewer/river.ts`), and lamps every 18 m. No rails, crates or barrels: none shows in the photos. Vehicles are not drawn yet.
- The sun stands at 38 degrees, higher than in January, or the side streets would lie in shade all day.

## Tokens

None at run time.
