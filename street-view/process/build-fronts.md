# Job: build the fronts of a block

Turns the measured fronts and the records of a block into what the viewer shows: one picture per usable photo front, one drawn front for every other face, and `scene.json`.

How the drawn fronts look is a job of its own: [draw-fronts.md](draw-fronts.md).

Run by `src/9-build-scene.ts`. It is code only. No model is called and nothing is downloaded. The agent's job is to look at the result and to find the cause of what is wrong.

## Every face from all its photos

A face wears the photos that show it, own photo or not (`layersOf` in `src/9-build-scene.ts`). Up to four are used:

1. The best view is flattened, and what stands before the wall is cut out along its outline (`src/wallLayers.ts`).
2. The other views are moved until they match it, and fill its holes (`src/alignLayers.ts`). One that does not match is left out.
3. Holes that are left are filled with the same wall: like parts beside them, or its rhythm of windows carried on (`src/mendLayer.ts`). A painted wall is not, because its lettering would be doubled.
4. The last holes take the light around them (`src/closeHoles.ts`).
5. The wall ends at its true roof line (`crownOf`). Hanging signs become thin boards that wear their own picture (`src/hangingSigns.ts`).

**The date is January 1940.** A photo whose id ends in a letter and shows no lot board is a retake from up to about 1955 (`isLater` in `src/wallReading.ts`). It supplies only what no photo of 1940 shows of upper storeys and plain walls: never a ground floor, sign, marquee, awning or demolition. Its views come last, its lowest 4.5 m and everything the reading lists as hung on the wall are cut out, no hanging sign or measured front is taken from it, and the roof line comes from the 1940 photos. Lettering painted on an upper wall is cut only where the reading lists it as a sign; look for it by eye.

A face is drawn only if no photo shows it, and then without lettering. Paving follows the photos, not `streets.json`, once two photos agree (`src/paving.ts`).

The numbered list below is how a front with a step 8 measurement is made. It comes first, and the other photos fill what it lacks.

## Inputs

| Input                                                    | From                                                      |
| -------------------------------------------------------- | --------------------------------------------------------- |
| `data/block-N/outlines.json`, `records/`, `streets.json` | steps 4 and 7, and by hand                                |
| `data/block-N/fronts/LOT.json`                           | step 8, see [measure-front.md](measure-front.md)          |
| `data/front-marks/`                                      | step 8: what stands before the houses, railings above all |
| `data/block-N/corrections.json`                          | facts that the sources get wrong, each with a reason      |
| the photos                                               | the store; every one must be there already                |
| `src/palette.json`                                       | the colours, one list per material                        |
| `materials/window-stock.jpg` in the store                | step 14, see [draw-fronts.md](draw-fronts.md)             |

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

1. **Are the edges right?** (`correctEdges` in `src/measuredFront.ts`) Windows stand in the middle of a row house, so a front whose windows sit to one side is moved by up to 0.7 m; that takes away the strip of the neighbour's window. Shop windows stand on the ground, so what lies below them is sidewalk and kerb and is cut off.
2. **Is the photo good enough?** A front is drawn when its photo has fewer than 34 pixels for a metre at the front's far end, or shows less than 55% of the front. With a fire escape of its own it takes 60 pixels, because a slanted view smears the ironwork over more of the wall than can be made good. A front that is drawn keeps the number of window columns that step 8 found. The numbers are the `MIN_` constants in `src/9-build-scene.ts`.
3. **A second face** of a corner building is tested by itself, so one photo may serve one street and not the other. It must show 80%, because nothing is known to fill its holes with, and have 50 pixels for a metre, because fences and iron before it are never taken out. The build prints the number. Sky past its far end means that the corner was marked on the next house; that strip is cut off. It is only a second face if its roof line falls away from the shared corner (`turnsAway` in `src/secondFace.ts`); a roof line that rises is the next house. If the photo shows all of it, its four marked corners are used and not the camera, which is only a guess there.
4. **A front without a photo of its own** is cut from a neighbour's photo, if that shows 80% of it (`neighbourView`). Block 59, lot 7 on Dey Street got its Stern Bros signs that way.
5. **Where is the roof?** (`src/roofLine.ts`) Sky that shows below the marked top is above the real roof line, with sheds, sign frames and stairs in it. The nearly level line that leaves 90% of the columns without sky is pulled up to the top of the front. Only what lies above the top windows is stretched. A drop of more than 1.1 m is left alone, for it is a stepped gable (block 621, lot 4).
6. **What is hidden?** Cars, people and posts from step 8; the edge of the negative; sky; and what the viewer builds in 3D: stoops, fences and railings, a neighbour's stoop too.
7. **Take the fire escape off** (`clearIron` in `src/clearIron.ts`). A flat one looks torn from the side. Within its marked box, and where its shadow or a neighbour's iron darkens a pier beside it, the wall is made anew: each course goes on as it looks where the wall is bare, so string courses and light stay. The windows are copied from bare columns, the same storey first; if no window is bare, they come from the stock of photographed windows (step 14). Cornice, other columns, signs, shop and door keep the photo. The viewer hangs a 3D fire escape there (`fireEscapeOf` in `src/fireEscape.ts`). Two exceptions: a house without a shop and without one bare window is drawn, and iron that the record does not know is a neighbour's, so it is taken off and nothing is hung there.
8. **Mend.** The lower end of a door or window repeats what shows right above. A hidden part of an upper floor is copied from the next window column or storey, if the wall around it fits. Everything else, and all of the street level, is filled with a plain drawing in the brightness of the photo around it. The filling has no bricks; they looked pasted on.
9. **One row, one colour** (`src/rowTone.ts`). Two houses side by side with the same height, windows, cornice and use are compared in the photos that show both. If their greys differ by less than 0.18 (as a logarithm), they get the wall and the colours that most of the row's records give.
10. **Tone.** A hazy photo is first spread over more of the range from black to white. The usual brightness of the wall is moved 80% of the way to one of three values, for a dark, middle or light wall in the record. Pure black and pure white are taken out. This is what makes neighbours look as if they stand in one street. A second wall in the same photo keeps part of its difference from the first, so that the shaded side of a corner building stays darker.
11. **Tint** (`src/tint.ts`). Material gives the colour, brightness decides how much of it shows: light parts turn to old white, never to pink. Brightness itself never changes, so black and white shows true greys.
12. **Glare and shade.** Glare in photographed shop windows is taken down, so that no white patch jumps out. Deep shade, as under an awning, is lifted about half of the way to the wall's brightness (`liftShade`). Shops, doors and signs are sharpened a little.
13. **Drawn fronts** take their colours through the same tint, so that they belong to one family with the photo fronts.
14. **Twins** (`src/twinFront.ts`). A house is often drawn because its own photo is too coarse, but that photo still tells what it is like. It is compared, blurred, with the good photo front next door, as it is and mirrored. From a likeness of 0.4 it wears the neighbour's photo. That is for houses without shops or signs only, of nearly the same height and width. If only the wall has the same tone, it takes the neighbour's colours, lintels and cornice. The building's facts in `scene.json` say what was borrowed and from which lot, and its photo's own share is 0.
15. **Bays.** A front is one flat plane. If the outline has a bay more than 0.3 m before it, the plane moves out to cover the bay (`beforeBays`), or the body would hide the front.

What the viewer adds (`viewer/litPhoto.ts`, `viewer/fronts.ts`): grain of brick or stone on bare wall only, never on windows, doors, signs, cornice or the shop, as the layout marks them; a soft shine on glass; and sides of openings in the blurred tone of the wall beside them. Faces that were not laid out get no grain and no shine. Stoop treads are plain stone; the photo only covers the risers.

## What a photo may be used for

- A spot of a wall is taken from a photo only where the camera sees it well
  (angle to the wall and pixels for a metre, `src/sight.ts`), more strictly
  from the wall's own sidewalk, and not through an elevated railway that the
  photo shows.
- A street front never gets a second copy of a shop, door, sign or iron.
  Storeys that no photo shows get stock windows; large holes at the foot get
  one plain tone.
- A hanging sign is found in all photos of a wall (`src/hangingSigns.ts`),
  cut out of every photo of it, and hung as a board with the picture that
  shows most of its face. Signs seen by two walls hang once (`src/oneSign.ts`).
- A roof line that two photos of the main front agree on, one to 3.3 m below
  the atlas's height, gives the house's height. Further off, step 9 prints the
  front as probably matched to the wrong house.
- `shownWell` in `scene.json` is the share of a front that photos show well.
  Proposed: under 0.3 the front is hopeless for code (a matter for an image
  model).
- A picture in `<store>/restored/<front id>.jpg` (approved by its name) is
  used as the front's photo, with no photo mixed in. The front is marked
  `restored`, and the viewer says that it is partly invented.
- A hanging sign is cut out only along its own outline. The hole shows another
  photo, else the courses beside it, else the photo stays.

## The photo's camera

The camera that step 8 finds can be several metres off, most of all if the photo looks along the street, and may then stand in a house across the street. `src/photoCamera.ts` moves it towards its front until it stands free with nothing in between. The build prints how many it moved. A moved camera sees its front larger than the photo does.

## One object, one time

Each thing in front of a wall is shown once. Never both ways.

| Thing                      | Shown as                       | Why                                                             |
| -------------------------- | ------------------------------ | --------------------------------------------------------------- |
| Stoop, area fence, railing | 3D, and taken out of the photo | It reaches into the sidewalk, so a flat one looks wrong at once |
| Fire escape                | 3D, and taken out of the photo | From the side a flat one looks like a torn smear                |
| Hanging sign               | the photo, flat                | Its text is worth more than its depth                           |

## Corrections

Only for a fact about a lot. A fault that could happen on another block is fixed in code.

| Entry          | Use it when                                                                                                                                                                                                |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `photoFronts`  | a corner building's photo shows the street that is not its address                                                                                                                                         |
| `sameBuilding` | one building covers several lots; the best photo stands for all                                                                                                                                            |
| `sameHeight`   | several lots are under one roof but keep a front each; put the best measured lot first                                                                                                                     |
| `openLots`     | a corner lot is open to both streets, as a filling station is. Give the depth of the low building along the party lines, and the four corners of its two faces in the photo, in grid units of 1000 by 1500 |
| `roofLines`    | the front was marked up to things on the roof and too little sky shows for step 9 to find it; give the metres down to the real edge                                                                        |
| `houses`       | step 6 or 8 took the wrong house, or several houses as one. Then run step 8 for that lot again: two model calls                                                                                            |

## Pass checks

- The build prints no line that starts with `CHECK`. Such a line names two fronts in one place; the lots usually need `sameBuilding`.
- Every line that says a front is `drawn` is true: look at its photo.
- Make one sheet of all `fronts/*.photo.jpg` that the scene uses, in rows of nine, and look at it before any street view. Squeezed windows, a neighbour's strip, leaning walls and torn patches show there at once, and it takes seconds. Draw the marked corners on the photo of each front that looks wrong.
- `node src/check-scene.ts` shows 0 problems.
- In the street views no neighbour stands out by colour or brightness alone. Compare a photo front beside a drawn one.
- No stoop, railing or fire escape shows twice. On the sheet of photo fronts no iron is left on the walls, and rebuilt walls show no step at the sides of the cleared part.
- `node src/11-compare.ts` on 8 lots or more: the same number of window columns and floors, the door in the same place, the signs readable where the photo has them.
- `npm test`, `npx tsc`, `npx eslint src viewer`

## Model used

None in the code. The looking was done by an agent on Opus 5.6.

## What was tried

| Tried                                                                          | Result                                                                                                              |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Building fire escapes in 3D and mending the wall behind                        | patches cut around the iron left stains on about 20 fronts; now the whole wall there is made anew, course by course |
| Drawing new windows on soft photo fronts                                       | they looked pasted on; dropped. A photo is now used whole or not at all                                             |
| Copying street level parts from beside a hole                                  | repeated a neighbour's stoop (block 621, lot 46); dropped                                                           |
| Drawn goods in the holes of photographed shop windows                          | pale boxes; the filling is now plain dark glass                                                                     |
| Tint of one strength at every brightness                                       | sunlit brick turned pink                                                                                            |
| The neutral tone curve of three.js                                             | purple brick, navy paint and black shade; `viewer/toneCurve.ts` replaces it                                         |
| Using a second face at any angle                                               | smears; it now has to pass the same test as a front                                                                 |
| Placing a second face by the camera of the first                               | leaning windows (block 59, lot 10); the marked corners are better                                                   |
| Leaving fire escapes flat in the photo                                         | good from the front, ghost lines and smears along the street, where people walk                                     |
| Fire escape fronts of 40 to 60 pixels, cleared                                 | string courses do not run level there, so the new wall has steps (block 621, lots 35, 66)                           |
| Filling a cleared wall with one smooth tone                                    | cloudy bands and a flat, new look; it takes grain and courses from the bare wall                                    |
| Drawing smeared fronts from their measured layout                              | doors that hang above the ground, where a car hid the foot; now only the column count is used                       |
| Taking a badly seen front from a neighbour's photo                             | wrong place and height (block 621, lot 29); now only for fronts that were never measured                            |
| Mirroring a whole door to finish its lower half                                | an arch at both ends; only the lowest 40% of what shows is repeated                                                 |
| Joining houses of one tone without asking for the same cornice and fire escape | a white tenement turned red (block 621, lot 38)                                                                     |
| Coarse noise in the filling                                                    | looked like stains; it is now nearly even                                                                           |

| Grain over the whole photo front, except set-back windows | bricks across shop glass, signs and doors, the worst fault of the second test |
| Sides of openings and treads wearing the photo's edge pixels | stripes, which the eye finds at once; a blurred tone is right |
| 80 pixels for a metre | shops looked soft close by; now 100, with cubic sampling. Better compression keeps the files nearly as small |
| Asking twins for the same number of window columns | the coarse photo miscounts them (block 622, lot 66); comparing the pictures works |

- Cutting what a railway hides by its place on the map alone threw away good
  photos taken after it came down.
- Filling large holes with similar parts of the wall repeated signs and shops.

## Known mistakes

- Running step 7 again for block 622 gives its lots without a photo the style of the corrected lot 61, a brownstone with a stoop. Their records were kept as they were, since lots 56 and 59 are brick tenements. Step 7 should look for a neighbour of the same size.
- White signs and sky behind the stepped gable of block 621, lot 4 still show at its top.
- Block 622, lot 59 (63-65 Perry Street, two rounded bays and a fire escape) shows well in the photo of lot 61 but has no photo of its own, so it is drawn from an invented record. A way to give a lot another lot's photo is missing.
- Close by, a photo front has 2 to 4 screen pixels for each of its own and stays soft.
- A front that is drawn because its photo has fewer than 34 pixels for a metre takes its windows from the record. Their number is right about half the time.
- A fire escape in 3D has a plain form: platforms at every floor of the marked box, one flight between two, a ladder. Its rails differ from the photo.
- Copied windows repeat, and scratches with them (block 59, lot 2).
- A second face or a front cut from a neighbour's photo was never laid out, so a fire escape on it stays flat (block 621, lot 61 on West 4 Street, lot 16 on Bleecker Street; block 59, lot 1 on West Street).
- Iron that hangs over a cornice, or below the lowest floor onto a shop, stays in the photo.
- Where a stoop or a car hid the foot of a wall, the filling is plain. Real basement windows are only there if step 8 measured them.
- Scratches on a negative stay (block 621, lot 55).
- The sign at the top of block 59, lot 7 on Dey Street is cut, because the building is a little too low.
- Worn lettering is true to the photo (block 59, lot 2: an old painted sign that ends in TIN CO).
- Half of a wall may be in the sun and half in shade, as on the day of the photo (Charles Street). It is left as it is.
- No colour has a source yet; see the note in `src/palette.json`.
- Holes left by a cut-out hanging sign in a shop front show as soft blurred
  patches, large where a photo saw the sign at a slant.
- Fire escapes are not cut out of the photos: they hide most of the wall from
  every photo of it.
