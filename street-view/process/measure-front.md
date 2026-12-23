# Job: measure one front for its photo

Turns the tax photo of a building into a straight-on picture of its front, true to scale, and measures the windows, doors, signs and stoop on it. The 3D front then wears the photo itself; [build-fronts.md](build-fronts.md) says how.

This way knows one rectangular front for each photo. [read-walls.md](read-walls.md) is to replace the first of its two calls; use that for new work on steps 8 and 9.

Run by `src/8-measure-fronts.ts`. It makes two model calls per front, each with one picture and no tools.

| Call    | Prompt                                             | Input                                    | Output                                                                                                     |
| ------- | -------------------------------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Mark    | [mark-front.prompt.md](mark-front.prompt.md)       | the photo with a labelled grid           | four corners of the front, and what stands before it                                                       |
| Lay out | [lay-out-front.prompt.md](lay-out-front.prompt.md) | the flattened front with a labelled grid | edges, window columns and rows, ground floor parts in order, signs in place, fire escape, stoop, obstacles |

Both answers are saved, under `data/front-marks/` and `data/front-layouts/`. A saved answer is never asked for again.

## Inputs, outputs and commands

|     |                                                                                                            |
| --- | ---------------------------------------------------------------------------------------------------------- |
| In  | the photos in the store, `outlines.json`, `locations.json`, `records/` and `corrections.json` of the block |
| Out | `data/block-N/fronts/LOT.json`, one for each photographed front                                            |

    export STREET_VIEW_STORE=/path/to/store
    node src/8-measure-fronts.ts 621 73 74   # leave the lots out for the whole block
    node src/9-build-scene.ts 621
    node src/11-compare.ts 621 73 74

To have a wrong answer asked for again, add the lot to `houses` in `corrections.json`, say which house it is, and run step 8 for that lot. The new answer is saved apart from the first. Do this only if the answer took the wrong house or the wrong edges; code can live with small errors.

## What code does

1. Finds the straight edges on the wall inside the marked corners (`src/wallLines.ts`).
2. Works out where the camera stood, from the corners, those edges, the front's true width on the map and one fixed lens (`src/frontPose.ts`). This repairs the foot of the wall, which cars usually hide.
3. Flattens the front with a homography (`src/flattenFront.ts`, OpenCV).
4. Settles the edges and height after the second call (`src/measuredFront.ts`).
5. Step 9 makes the picture; see [build-fronts.md](build-fronts.md).

## Pass checks

- The number of window columns fits the picture. Compare with `node src/11-compare.ts BLOCK LOT`.
- The height is close to the city's roof height, where there is one.
- Neither side of the front shows a slice of the neighbour.
- The front is not drawn in step 9 for a reason that better marks would cure. Step 9 prints a line for each front it draws.

## What was tried

Trial on 8 fronts, chosen to include hard ones, with corners marked by eye for comparison. The photo grid is 1000 by 1500.

| Method                                        | Middle error | Error at 9 in 10 corners |
| --------------------------------------------- | ------------ | ------------------------ |
| Sonnet, low effort, alone                     | 13           | 84                       |
| the same, then the camera fit with wall edges | 12           | 43                       |

- Finding the corners with code alone was not tried on its own. The wall edges are only sought inside corners that a model has marked.
- A longer prompt about parked cars did not help, and one front went to the wrong house. It is not used.
- Positions have to be asked for in pixels. Asked for in metres, the model was off by up to a tenth of the front.
- Haiku was not tried on either call.

On the first 17 fronts the window columns all matched the photo. About 101 fronts are measured now, on blocks 59 and 621 and one side of block 622, and each was checked by eye against its photo by an agent. 16 of them had the wrong house or two houses as one, and were asked for again through `corrections.json`. Reading the whole photo gets them right about half the time.

## Tokens

About 4,500 to mark a front and 3,600 to lay it out: 8,100 per front with Sonnet 5.5 at low effort.

## Known mistakes

- The reader may take the next house for the one that is meant, and the layout then looks good but squeezed (block 622, lot 61: a 50-foot front on 19 feet). Compare the width on the map with the number of windows, and correct it in `corrections.json` under `houses`. Move the old `-checked` answers of steps 6 and 8 away first, or they are used again.
- The front is taken to be the one on the lot's address. A corner photo may show the other street. Put that in `corrections.json`.
- A photo taken along the street gives a soft picture, because few of its pixels fall on the front. Step 9 then draws the front (block 621, lots 16, 29 and 30).
- Signs and fire escapes that stick out are flat on the wall, and lean as they did from the camera.
- A row of like houses may be marked as one front. Its windows then come out too narrow, and step 8 prints `CHECK` (block 621, lot 78; block 59, lot 15). Say in `houses` which house it is and measure it again.
- The next house in the same line may be marked as a second face. Its roof line rises where that of a real second face falls away; step 8 now leaves such a mark out (block 59, lots 10 and 25).
- An L-shaped building has no single front to measure. A corner filling station needs `openLots` in `corrections.json`.
- Where cars hide the whole foot of a wall the height can be far off (block 59, lot 5: 7.7 m for a garage of 5.4 m). `sameHeight` corrects it.
- A shadow stays on the wall that it fell on.
