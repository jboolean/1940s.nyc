# Job: build the fronts of a block

Turns the measured fronts and the records of a block into what the viewer shows: one picture per usable photo front, one drawn front for every other face, and `scene.json`.

Run by `src/9-build-scene.ts`. It is code only. No model is called and nothing is downloaded. The agent's job is to look at the result and to find the cause of what is wrong.

## Inputs

| Input | From |
| --- | --- |
| `data/block-N/outlines.json`, `records/`, `streets.json` | steps 4 and 7, and by hand |
| `data/block-N/fronts/LOT.json` | step 8, see [measure-front.md](measure-front.md) |
| `data/front-marks/` | step 8: what stands before the houses, railings above all |
| `data/block-N/corrections.json` | facts that the sources get wrong, each with a reason |
| the photos | the store; every one must be there already |
| `src/palette.json` | the colours, one list per material |

## Outputs

- `fronts/ID.photo.jpg` in the store: a front from its photo, tinted
- `fronts/ID.stoop.jpg` in the store: the outside steps, cut from the photo
- `data/block-N/scene.json`

## Commands

    export STREET_VIEW_STORE=/path/to/store
    node src/9-build-scene.ts 621            # the whole block, 2 to 3 minutes
    node src/9-build-scene.ts 621 46 47      # only these lots, the rest as built last
    node src/11-compare.ts 621 46 47         # photo, drawn front, photo front
    node src/12-take-views.ts 621            # the fixed street views

Name single lots only when the code has not changed for the others.

## How a front is made

1. **Is the photo good enough?** A front is drawn when its photo has fewer than 34 pixels for a metre at the front's far end, or shows less than 55% of the front. With a fire escape it takes 48 pixels, because a slanted view smears the ironwork over the wall. The numbers are the `MIN_` constants in `src/9-build-scene.ts`. A second face of a corner building is tested by itself, so one photo may serve one street and not the other.
2. **What is hidden?** Cars, people and posts from step 8; the edge of the negative; sky; and what the viewer builds in 3D: stoops, fences and railings, a neighbour's stoop too.
3. **Mend.** A hidden part of an upper floor is copied from the next window column or storey, if the wall around it fits. Everything else, and all of the street level, is filled with a plain drawing in the brightness of the photo around it.
4. **Tone.** The usual brightness of the wall is moved 80% of the way to one of three values, for a dark, middle or light wall in the record. Pure black and pure white are taken out. This is what makes neighbours look as if they stand in one street.
5. **Tint** (`src/tint.ts`). Material gives the colour, brightness decides how much of it shows: light parts turn to old white, never to pink. Brightness itself never changes, so black and white shows true greys.
6. **Glare** in photographed shop windows is taken down, so that no white patch jumps out.
7. **Drawn fronts** take their colours through the same tint, so that they belong to one family with the photo fronts.

## One object, one time

Each thing in front of a wall is shown once. Never both ways.

| Thing | Shown as | Why |
| --- | --- | --- |
| Stoop, area fence, railing | 3D, and taken out of the photo | It reaches into the sidewalk, so a flat one looks wrong at once |
| Fire escape on a photo front | the photo, flat | Taken out, it left stains and torn windows on every front |
| Fire escape on a drawn front | 3D | There is no photo |
| Hanging sign | the photo, flat | Its text is worth more than its depth |

## Corrections

Only for a fact about a lot. A fault that could happen on another block is fixed in code.

| Entry | Use it when |
| --- | --- |
| `photoFronts` | a corner building's photo shows the street that is not its address |
| `sameBuilding` | one building covers several lots; the best photo stands for all |
| `sameHeight` | several lots are under one roof but keep a front each; put the best measured lot first |
| `openLots` | a corner lot is open to both streets, as a filling station is. Give the depth of the low building along the party lines, and the four corners of its two faces in the photo, in grid units of 1000 by 1500 |
| `houses` | step 6 or 8 took the wrong house |

## Pass checks

- The build prints no line that starts with `CHECK`. Such a line names two fronts in one place; the lots usually need `sameBuilding`.
- Every line that says a front is `drawn` is true: look at its photo.
- In the street views no neighbour stands out by colour or brightness alone. Compare a photo front beside a drawn one.
- No stoop, railing or fire escape shows twice.
- `node src/11-compare.ts` on 8 lots or more: the same number of window columns and floors, the door in the same place, the signs readable where the photo has them.
- `npm test`, `npx tsc`, `npx eslint src viewer`

## Model used

None in the code. The looking was done by an agent on Opus 5.6.

## What was tried

| Tried | Result |
| --- | --- |
| Building fire escapes in 3D and mending the wall behind | stains, torn windows and doubled stairs on about 20 fronts; dropped |
| Drawing new windows on soft photo fronts | they looked pasted on; dropped. A photo is now used whole or not at all |
| Copying street level parts from beside a hole | repeated a neighbour's stoop (block 621, lot 46); dropped |
| Drawn goods in the holes of photographed shop windows | pale boxes; the filling is now plain dark glass |
| Tint of one strength at every brightness | sunlit brick turned pink |
| The neutral tone curve of three.js | purple brick, navy paint and black shade; `viewer/toneCurve.ts` replaces it |
| Using a second face at any angle | smears; it now has to pass the same test as a front |

## Known mistakes

- A front that is drawn because of a slanted photo takes its windows from the record, not from the photo. Their number is right about half the time.
- A flat fire escape shows as flat to a person who stands right under it. Its shadow is the one of the photo's day.
- Where a stoop or a car hid the foot of a wall, the filling is plain. Real basement windows are only there if step 8 measured them.
- Scratches on a negative stay (block 621, lots 55 and 58).
- Half of a wall may be in the sun and half in shade, as on the day of the photo (Charles Street). It is left as it is.
- No colour has a source yet; see the note in `src/palette.json`.
