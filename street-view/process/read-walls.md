# Job: read every wall in a photo

Reads one tax photo once and takes everything from it: every wall of every building, whatever its shape, what sticks out from the walls, what stands before them, the paving, and the businesses.

Step 6 (`src/6-read-photos.ts`) runs it on every photo of a block. Step 8b (`src/8b-find-walls.ts`) finds which wall of the map each wall in a photo is, and step 9 builds every face from all photos that show it. The older marking of step 8 ([measure-front.md](measure-front.md)) is still used where a block has it, because it lays out windows more exactly. A new block does not need it.

## Which wall of the map is it?

Which house each wall is, is told [below](#which-wall-of-the-map-is-it-1). Before a match is used for the look of a building, the code (`src/wallViews.ts`) turns it down when:

- the roof in the photo is much lower or higher than the building can be (`roofFits`). This catches a row of houses that was read as one wall and squeezed onto one narrow house;
- the wall is in the photo as a street front and on the map as a hidden side, or the other way round, unless nothing else fits;
- the best photo of the face has under 16 pixels a metre. Windows run into streaks there, so the face is drawn.

Heights: a height from the city's file comes first, then the measured one if it is within 1.5 times of what the floors make, then the floors.

## One photo, one thread

One model reads one photo, in one conversation of three questions. The photo is sent once, and the later questions build on the first answer. Never give the same photo to several agents.

| Question   | Prompt                                                 | Picture                                                                           | Answer                                                                                                                                                |
| ---------- | ------------------------------------------------------ | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Walls      | [read-walls.prompt.md](read-walls.prompt.md)           | the photo, 1000 by 1500, with a labelled grid                                     | outline, shape, level and upright lines, folds, lines between houses, lettering; paving                                                               |
| Things     | [read-things.prompt.md](read-things.prompt.md)         | none                                                                              | `attached`: what sticks out from a wall or stands on a roof. `free`: what stands apart from buildings. `unusual`: what our questions have no room for |
| Businesses | [read-businesses.prompt.md](read-businesses.prompt.md) | the lowest 330 grid units of the fronts, cut from the full photo, 1 or 2 pictures | name, lettering as seen and in full, kind of business                                                                                                 |

The prompt of the first question is the system prompt. Low effort, no tools. Save each answer and never ask for it again.

One pass is enough. Send a wall to a stronger model once, by itself, only if the checks below reject it. Set a token limit for that before the run.

## From an answer to flat walls

This is code. No one picks corners by hand.

1. **Upright.** All upright lines in a photo meet in one point. Find it from the `upright` lines of all walls together, and leave out lines more than about 2 degrees off.
2. **Level.** Find the point where the `level` lines of the wall meet.
3. **Check.** With the camera's focal length of 1400 grid units, the two directions must be at a right angle. Try the shared upright and the wall's own, and keep the better one. Under 85 degrees, the wall will lean.
4. **Repair a leaning wall** from another wall of the same building that passed: a side wall is at a right angle to its front. If there is none, send the wall to the stronger model.
5. **Flatten**, then cut along `outline`. Keep the cut shape. A wall is never filled up to a rectangle.
6. **Scale** from the width on the map, or from the height of a neighbour if a `cut` end hides the width.

## Shapes

| Shape                          | What to build                                                                                                                                                 |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stepped gable, crown, parapet  | the wall ends at its true outline, with nothing behind the open parts. What shows behind it belongs to another building                                       |
| Two or more faces              | one wall for each face, joined at the shared corner. One photo serves every face that passes                                                                  |
| Curved                         | bend the flat picture along the curve of the lot's outline on the city map. **Take the curve from the map, not from the reader**, who calls curved walls flat |
| Bays                           | cut at `folds`, and move each strip out by the depth on the map, or 0.6 m                                                                                     |
| Angled                         | one flat part for each stretch between folds                                                                                                                  |
| A row of like houses           | cut at the lot lines on the map, scaled to the row. Use `splits` to check, not to decide                                                                      |
| Low building before a high one | two walls at two depths. The high one keeps only what shows above the low roof                                                                                |
| Set back from the street       | the depth comes from the map. If the photo shows a wall behind its neighbour's front, believe the photo                                                       |

## Protrusions

Each thing is shown once: in 3D and cut from the wall, or left in the wall's picture.

| Thing                                 | Do                                                                                             |
| ------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Hanging sign (`facing: along`)        | cut out; a thin board at a right angle to the wall, `out` metres wide, wearing its own picture |
| Marquee, canopy, awning, porch        | cut out; a box or slope as deep as `out`, its faces from the photo                             |
| Fire escape, stoop, railing           | 3D, as in [build-fronts.md](build-fronts.md)                                                   |
| Roof sign, sign frame                 | a board or open frame on the roof, wearing its own picture                                     |
| Water tank, chimney, stair head       | simple 3D shapes at the place and size shown                                                   |
| Cornice, flat sign (`facing: street`) | leave in the picture; bring forward by `out` if over 0.3 m                                     |
| Elevated railway                      | a 3D model of its own; never part of a wall                                                    |

## What stands in front

Cut every `free` thing out along its outline, 5 grid units wider. Fill only those holes, in this order:

1. another photo that shows the same part of the wall
2. the same wall beside the hole, or the next window column or storey
3. plain wall in the tone around it, with no invented sign, door or window

A hole is no reason to reject a wall. **Every building with a photo wears it.** Draw a wall only if no photo shows it, and then without lettering.

Things in `free` also go on the list for [street-accessories.md](street-accessories.md), traffic lights included.

## Signs that are partly hidden

Nothing in the scene may show half a word as if it were the whole sign. The first build painted "CATESSEN", "CAST BRON" and "SUPER RAD", because a covered or cut-off sign was read as complete and then drawn.

1. Show the sign from the photo, not redrawn. Look first for another photo that shows all of it.
2. If part is hidden by something in front, fill the hole with the plain ground of the sign. If the last question gave the whole word in `full`, the missing letters may be drawn in the style of the others.
3. If the word stays incomplete and the thing that hid it is no longer there, leave the sign's ground blank there rather than invent letters.
4. Never draw text that has "…" or "?" in it.

`lettering` is what shows, `full` is what it must have said. Keep both: only `lettering` is evidence.

## Which wall of the map is it

Step 8b places the camera of every photo on the city map, and so finds which house each wall is. It asks no model.

1. **Each photo by itself** (`src/planCamera.ts`). Level and upright lines give the camera's tilt. The arrow of the lot board, the streets' directions and the photo's own lot give places to try. Each place is judged by how well the map explains the photo: joints between houses, level lines, the foot and roof of each wall, front or bare side, house numbers, and the arrow. The ten best places are kept.
2. **All photos of the block together** (`src/matchRows.ts`). Photos that show the same house must agree on its height, its look (`src/faceTexture.ts`) and the names on it. Of each photo's places, the one that agrees best with the others is taken. What the others say has a limit, so they cannot push a photo off a place that fits it well.
3. **Doubts.** A wall is listed in `doubts` if another place fits nearly as well, if the photo as a whole fits badly, if no face fits, or if a house number or the board's arrow speaks against it. A wall that is less than half sure is not used.

What it goes by, and what to do when it is wrong:

- The board's arrow points at the lot, or within about 45 grid units of it. Trust it, not the largest house: on the Bowery the nearest house filled half of the picture.
- A sign may hang on the house beside its shop. The first pins for the Bowery went by signs and were all one house off; the restaurant at number 15 has its number on its own window, and the arrows agree with it.
- A wall cut off at the top of the photo is at least as high as it shows, no more is known. Under an elevated railway that is most walls.
- Look at the contact sheet. If a photo is matched wrongly, find out why first. Only if that cannot be cured, write the walls into `knownWalls` in `corrections.json`. An empty list leaves a wall out.
- A photo filed under the wrong lot, or taken after the lot changed, goes into `leaveOut`.
- Storeys that no photo shows get photographed windows from the stock (`src/unseenStoreys.ts`). How many storeys comes from the atlas; `floors` in `corrections.json` overrules it.

`node src/8b-find-walls.ts <block> out.json` tries the matching without any pins and writes only that file and the contact sheets. `node src/score-walls.ts <block> out.json` scores it against `data/matched-walls.json`. A wall that got only some of its houses counts as right and is counted apart.

| Block, without pins | Rules before | Now        | Now wrong and not listed | Time  |
| ------------------- | ------------ | ---------- | ------------------------ | ----- |
| 289                 | 8 of 43      | 37 of 43   | 2                        | 1 min |
| 621 with 622        | 318 of 347   | 314 of 347 | 19                       | 3 min |
| 59                  | 95 of 96     | 90 of 96   | 2                        | 47 s  |

The truth for 59 and 621 began as the old rules' own matches. It was corrected only where the new ones differed and the photo settled it, so it favours the old rules. `walls.json` of those two blocks still holds the old matches, some of them wrong: on 621 the photos 30, 53, 73a and 74a, and 66, 67 and 161 of block 622, were a house off.

Still weak: the far end of a row (Bleecker Street lots 23 and 24 in the photos of lots 19 and 20), walls that stand outside the mapped blocks, photos across a wide junction (621 lot 1), and side walls seen over a low roof.

## Paving

One photo is not enough: on West 59 Street two photos gave stone block and four gave asphalt. Take the most frequent answer on a street among those with `roadSure: true`. If they disagree, look at the two clearest photos. Write the lots into `source` in `streets.json`.

## Businesses

A by-product for a directory of 1940. Nothing in the scene depends on it.

- `trade` is free text, as exact as the signs allow. Categories come later, in another project, so none are assigned here.
- Keep `lettering` as read, with the photo's identifier, `wall`, `number` and `at`, so that every entry can be checked and later matched to an address.
- The same shop shows in several photos. Keep all readings and join them by building; the clearest one wins. Different readings of one name are a sign to look.
- Nothing goes into the database without the owner's approval.

## Pass checks

- Draw all outlines on their photos and look at them on one sheet for the block.
- Put all flattened walls on a second sheet: windows upright, sills level, lettering readable.
- No wall holds two faces of a building. A window row that bends in the flat picture shows it.
- No car, person or pole is left in a flat wall.
- Compare 10 business names for each block with the full photos.

Test any change of the prompts on `data/hard-photos.json`. How to change them is in [learn.md](learn.md).

## What was tried

| Tried                                                   | Result                                                                                                        |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Smallest, middle and largest model on 3 photos          | the smallest merged buildings; middle and largest did about equally well, the largest for 1.7 times the price |
| Two passes instead of one                               | little better                                                                                                 |
| Outlines instead of boxes for things in front           | cars, people, poles and signs cut out closely                                                                 |
| A small depth model for things in front                 | found near cars, missed most people and poles                                                                 |
| An outlining model started from the reader's outlines   | no gain                                                                                                       |
| Flattening from level and upright lines, 11 hard photos | about 35 of 40 walls came out right by eye                                                                    |
| Each wall with its own upright lines only               | plain side walls leaned; sharing the lines over the photo cured most                                          |
| Side wall at a right angle to its front                 | cured two walls that could not be flattened at all (1049 lots 7 and 60)                                       |
| A ruler test for curved walls in the prompt             | bays are found, but the curved front of 1049 lot 29 is still called flat                                      |
| Small lettering read from the photo at 1000 wide        | "Cankmar's" for Centemeri; full-size close-ups cured it, and gave "Park-Way Shirt Shops" and "920 Ninth Ave." |

## Known mistakes

- Two readings of one photo differ a little: the row on 1049 lot 60 got 3 lines between houses once and 2 the next time, and leaned once.
- A front and its narrow return may come as one wall (1049 lot 7, the brownstone).
- The side wall with the Lion beer sign (621 lot 4) still leans in one reading of two.
- `out` is a guess from the picture.
- A stand's outline may take in the ground between its legs.
- Small lettering is misread now and then even in close-ups ("Frank Keyes" for "trunk keys" on 1049 lot 38).
- Curves, protrusions in 3D and the filling of holes from other photos are rules here, not tested code.

## Cost

About $0.10 a photo at list price: walls and things $0.06 to $0.07, businesses $0.03 to $0.05 with close-ups. It takes under a minute.
