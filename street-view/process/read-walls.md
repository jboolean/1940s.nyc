# Job: read every wall in a photo

Reads one tax photo once and takes everything from it: every wall of every building, whatever its shape, what sticks out from the walls, what stands before them, the paving, and the businesses.

Step 6 (`src/6-read-photos.ts`) runs it on every photo of a block. The prompts are the `read-*.prompt.md` files beside this sheet.

## One photo, one thread

One model reads one photo, in one conversation of three questions. The photo is sent once, and the later questions build on the first answer. Never give the same photo to several agents.

| Question   | Prompt                                                 | Picture                                                                           | Answer                                                                                                                                                |
| ---------- | ------------------------------------------------------ | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Walls      | [read-walls.prompt.md](read-walls.prompt.md)           | the photo, 1000 by 1500, with a labelled grid                                     | outline, shape, level and upright lines, folds, lines between houses, lettering; paving                                                               |
| Things     | [read-things.prompt.md](read-things.prompt.md)         | none                                                                              | `attached`: what sticks out from a wall or stands on a roof. `free`: what stands apart from buildings. `unusual`: what our questions have no room for |
| Businesses | [read-businesses.prompt.md](read-businesses.prompt.md) | the lowest 330 grid units of the fronts, cut from the full photo, 1 or 2 pictures | name, lettering as seen and in full, kind of business                                                                                                 |

The prompt of the first question is the system prompt. Low effort, no tools. Save each answer and never ask for it again.

One pass is enough. Keep both `lettering`, what shows, and `full`, what a half-hidden sign must have said: only `lettering` is evidence.

## Paving

One photo is not enough: on West 59 Street two photos gave stone block and four gave asphalt. Take the most frequent answer on a street among those with `roadSure: true`. If they disagree, look at the two clearest photos. Write the lots into `source` in `streets.json`.

## Businesses

A by-product for a directory of 1940. Nothing in the scene depends on it.

- `trade` is free text, as exact as the signs allow. Categories come later, in another project, so none are assigned here.
- Keep `lettering` as read, with the photo's identifier, `wall`, `number` and `at`, so that every entry can be checked and later matched to an address.
- The same shop shows in several photos. Keep all readings and join them by building; the clearest one wins. Different readings of one name are a sign to look.
- Nothing goes into the database without the owner's approval.

## Pass checks

- Compare 10 business names for each block with the full photos.
- Test any change of the prompts on `data/hard-photos.json`. How to change them is in [learn.md](learn.md).

## What was tried

| Tried                                            | Result                                                                                                        |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| Smallest, middle and largest model on 3 photos   | the smallest merged buildings; middle and largest did about equally well, the largest for 1.7 times the price |
| Two passes instead of one                        | little better                                                                                                 |
| Outlines instead of boxes for things in front    | cars, people, poles and signs cut out closely                                                                 |
| A ruler test for curved walls in the prompt      | bays are found, but the curved front of 1049 lot 29 is still called flat                                      |
| Small lettering read from the photo at 1000 wide | "Cankmar's" for Centemeri; full-size close-ups cured it, and gave "Park-Way Shirt Shops" and "920 Ninth Ave." |

## Known mistakes

- Two readings of one photo differ a little: the row on 1049 lot 60 got 3 lines between houses once and 2 the next time, and leaned once.
- A front and its narrow return may come as one wall (1049 lot 7, the brownstone).
- `out` is a guess from the picture.
- A stand's outline may take in the ground between its legs.
- Small lettering is misread now and then even in close-ups ("Frank Keyes" for "trunk keys" on 1049 lot 38).

## Cost

About $0.10 a photo at list price: walls and things $0.06 to $0.07, businesses $0.03 to $0.05 with close-ups. It takes under a minute.
