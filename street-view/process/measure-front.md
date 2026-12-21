# Job: measure one front for its photo

Turns the tax photo of a building into a straight-on picture of its front, true to scale, and measures the windows, doors, signs and stoop on it. The 3D front then wears the photo itself.

Run by `src/8-measure-fronts.ts`. It makes two model calls per front, each with one picture and no tools.

| Call | Prompt | Input | Output |
| --- | --- | --- | --- |
| Mark | [mark-front.prompt.md](mark-front.prompt.md) | the photo with a labelled grid | four corners of the front, and what stands before it |
| Lay out | [lay-out-front.prompt.md](lay-out-front.prompt.md) | the flattened front with a labelled grid | edges, window columns and rows, ground floor parts in order, signs in place, fire escape, stoop, obstacles |

Both answers are saved, under `data/front-marks/` and `data/front-layouts/`. A saved answer is never asked for again.

## What code does

1. Finds the straight edges on the wall inside the marked corners (`src/wallLines.ts`).
2. Works out where the camera stood, from the corners, those edges, the front's true width on the map and one fixed lens (`src/frontPose.ts`). This repairs the foot of the wall, which cars usually hide.
3. Flattens the front with a homography (`src/flattenFront.ts`, OpenCV).
4. Settles the edges and height after the second call (`src/measuredFront.ts`).
5. Step 9 cuts out obstacles, sky and the edge of the negative, matches the tone to the record, tints by area, and draws in what is missing (`src/photoFront.ts`).

## Pass checks

- The number of window columns fits the picture. Compare with `node src/11-compare.ts BLOCK LOT`.
- The height is close to the city's roof height, where there is one.
- Neither side of the front shows a slice of the neighbour.

## What was tried

Trial on 8 fronts, chosen to include hard ones, with corners marked by eye for comparison. The photo grid is 1000 by 1500.

| Method | Middle error | Error at 9 in 10 corners |
| --- | --- | --- |
| Sonnet, low effort, alone | 13 | 84 |
| the same, then the camera fit with wall edges | 12 | 43 |

- Finding the corners with code alone was not tried on its own. The wall edges are only sought inside corners that a model has marked.
- A longer prompt about parked cars did not help, and one front went to the wrong house. It is not used.
- Positions have to be asked for in pixels. Asked for in metres, the model was off by up to a tenth of the front.
- Haiku was not tried on either call.

On the 17 fronts measured so far the window columns all match the photo, checked by eye by the agent that built this. Reading the whole photo gets them right about half the time.

## Tokens

About 4,500 to mark a front and 3,600 to lay it out: 8,100 per front with Sonnet 5.5 at low effort.

## Known mistakes

- The front is taken to be the one on the lot's address. A corner photo may show the other street. Put that in `corrections.json`.
- A photo taken along the street gives a soft picture, because few of its pixels fall on the front (block 621, lot 13).
- Signs and fire escapes that stick out are flat on the wall, and lean as they did from the camera.
- A neighbour's photo rarely mends a hidden part. At street level it shows the same cars, and higher up the two views seldom line up well enough. The code tries, and skips a poor match; on these 17 fronts it skipped all of them.
- A shadow stays on the wall that it fell on.
