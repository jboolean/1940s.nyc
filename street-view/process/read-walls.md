# Job: read every wall in a photo

Reads one tax photo once and takes everything from it: every wall of every building, whatever its shape, what sticks out from the walls, what stands before them, the paving, and the businesses.

Step 6 (`src/6-read-photos.ts`) runs it on every photo of a block. Step 8b (`src/8b-find-walls.ts`) finds which wall of the map each wall in a photo is, and step 9 builds every face from all photos that show it. The older marking of step 8 ([measure-front.md](measure-front.md)) is still used where a block has it, because it lays out windows more exactly. A new block does not need it.

## Which wall of the map is it?

A photo's camera is worked out from its walls, then every wall is laid against the faces on the map (`src/wallViews.ts`). The code turns down a match when:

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

Step 8b matches the walls a reader found with the walls on the map. What it goes by, and what to do when it is wrong:

- The surveyor's board stands before the photographed lot, but it may stand beyond the nearest house. Trust the board, not the largest house. On the Bowery the nearest house filled half of the picture, and the shop numbers proved the board right.
- A wall cut off at the top of the photo says nothing about its roof, so its height is not compared. Under an elevated railway that is most walls.
- Look at the contact sheet and at pictures of the matched walls. If a photo is matched wrongly, read a house number or shop name in it, find that lot in the database, and write it into `knownWalls` in `corrections.json`. An empty list leaves a wall out.
- A photo filed under the wrong lot, or taken after the lot changed, goes into `leaveOut`.
- Storeys that no photo shows get photographed windows from the stock (`src/unseenStoreys.ts`). How many storeys comes from the atlas; `floors` in `corrections.json` overrules it.

Step 8b also lists matches to check (`doubts` in `walls.json`): a house number read on a wall that the matched house cannot have, and a lot board whose arrow points at a house of another lot. They are still used, and many are false alarms. `node src/score-walls.ts <block>` scores the matches against `data/matched-walls.json`. On block 289 the rules alone get 10 of 40 checked walls, so its pins stay. Tried without success: weighing house numbers in the fit, and holding the wall behind the board to the photo's lot, which shifted good rows.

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
