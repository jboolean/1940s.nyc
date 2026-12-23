# Job: draw fronts without a photo

Dresses every wall that no tax photo shows: the invented rows across the streets, the pier sheds on the river, and the lots whose photo is too poor. A lot with a photo should wear it, see [read-walls.md](read-walls.md); drawing it is only what the code does today. They have to look like the photographed neighbours, and no two in a row alike.

It is code. The one job that needs eyes is choosing real windows from the photos (step 1). It was built by an agent on Opus 5.6.

## Inputs

| Input                                   | From                                                                               |
| --------------------------------------- | ---------------------------------------------------------------------------------- |
| Outlines and heights across the streets | [lay-out-streets.md](lay-out-streets.md), through `src/masses.ts`                  |
| The block's records                     | step 7. Invented houses borrow material, cornice, window heads and trade from them |
| `data/window-stock.json`                | chosen by eye, see below                                                           |
| the photos and `data/block-N/fronts/`   | the store and step 8                                                               |

## Outputs

- `materials/window-stock.jpg` in the store: every chosen window in one picture
- `masses` in `scene.json`, with a layout for each wall that a street can see. `signBasis: "invented"` marks signs that no source shows

## Steps and commands

Run in `street-view/`, with `STREET_VIEW_STORE` set.

1. **Stock.** The list serves the whole city, so a new block works without this step. Add to it when a block has good photos of a kind that the list lacks.
   1. `node src/14-make-window-stock.ts --candidates show-window 59` writes a sheet of every shop window of the block to `compare/` in the store. Other kinds: `window`, `door`, `garage-door`. Each picture has a ruler of tenths.
   2. Add an entry for each good one: `kind`, `block`, `lot`, `part` (the label on the sheet) and `trim`, the part to keep in shares: left, top, right, bottom.
   3. `node src/14-make-window-stock.ts` cuts them out. It also writes `photo` into each new entry, so that measuring the front again later moves nothing. To change a `trim`, delete the entry's `photo` first.
2. `node src/9-build-scene.ts N`
3. `node src/check-scene.ts N`
4. `node src/12-take-views.ts N` and look at the far sides of the streets.

### Which windows to take

- Sharp, straight, with nothing before them: no car, person or post.
- **No firm's name.** Price cards and words such as "radio repairs" are fine. Cut a name off with `trim`.
- From a slanted photo, cut off the side of the reveal. The picture is stretched back to a full window.
- Shop windows by trade: `radio`, `hardware`, `food`, `lunch`, `general`, `vacant`. Upper windows: `window` for one or two panes, `loft-window` for many.

## How a front is made

| Part                     | Where                                | Rule                                                                                                                                                                                                                                                                     |
| ------------------------ | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Which walls get a front  | `src/dressMass.ts`                   | only those with a street before them; the others stay bare brick                                                                                                                                                                                                         |
| House                    | `src/dressMass.ts`                   | a photographed house of the block, with the window heads or the cornice of another                                                                                                                                                                                       |
| Shops                    | `src/kitLayout.ts`                   | one for each 9 m. Bay width, door place, sign band, foot and stairs door vary within the limits that measured shops show                                                                                                                                                 |
| Signs                    | `src/shopNames.ts`                   | **To be removed: the owner wants no invented signs.** Until then they say only what is sold. The trades follow the real signs of the block, so Radio Row gets radio shops                                                                                                |
| Goods                    | `viewer/shopfront.ts`                | the trade is read off the sign, real or invented, and picks the pictures                                                                                                                                                                                                 |
| Awnings, shutters        | `viewer/shopfront.ts`                | January: about half have an awning, nearly all rolled up; one shop in eleven is shut                                                                                                                                                                                     |
| Wall                     | `viewer/drawnWall.ts`                | cut into patches, so that soot can lie under sills and cornice, and damp vary                                                                                                                                                                                            |
| Glass                    | `viewer/glazing.ts`                  | one mesh for all windows of a front, with a soft shine of the sky                                                                                                                                                                                                        |
| Pier sheds               | `src/pier.ts`, `viewer/pierFront.ts` | built whole, sides and roof too: doors of two panelled leaves set back between pilasters, some run open; a deep cornice, canopies, an arched or gabled head house for each pier. 30 m sheds with 10 m slips of water between. Numbers are invented and rise to the north |
| River                    | `viewer/river.ts`                    | water past the bulkhead, ships or masts in most slips, a timber edge and bollards. A walker cannot go past the edge (`viewer/places.ts`)                                                                                                                                 |
| Roofs across the streets | `viewer/roofs.ts`                    | chimneys, stair heads, water tanks on the taller ones                                                                                                                                                                                                                    |
| Shop variety             | `viewer/shopfront.ts`                | wide or narrow panes, some blinds part drawn, doorway sides in the shop's paint                                                                                                                                                                                          |
| Garage signs             | `src/dressMass.ts`                   | a garage gets GARAGE, TRUCKING and the like, never a shop's trade                                                                                                                                                                                                        |

Every choice comes from the front's id through `seeded`, so a front never changes from one build to the next.

## Pass checks

- In no view do two shops side by side share windows, door place and colour.
- No sign names a firm.
- Across a riverside street stand sheds, not shops.
- Drawn windows are not the first thing to stand out beside a photo front.
- `npm test`, `npx tsc`, `npx eslint src viewer`

## Cost

Block 59, one still view of Dey Street with its shadows, all passes together:

|                                              | Draws  | Triangles    |
| -------------------------------------------- | ------ | ------------ |
| Windows built from boxes, every wall dressed | 13,414 | 10.8 million |
| Windows from photos, only walls that show    | 11,084 | 7.1 million  |

## Model used

None at run time. An agent on Opus 5.6 chose the windows.

## What was tried

| Tried                                                  | Result                                                                             |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| Goods built from small boxes behind two panes of glass | dark glass with specks, the same in every shop; replaced by photographs            |
| Cutting windows from the finished photo fronts         | grey patches where cars had been taken out; they now come straight from the photos |
| Strong patches of colour over the goods                | confetti; the patches are now large and faint                                      |
| Shop woodwork round warehouse doors                    | long blank green walls; loading doors now stand in the bare wall                   |
| Lots of uneven width between real outlines             | slits of 0.8 m in the row; there all lots are equal                                |
| A text hash for the dirt at every corner of a wall     | tens of seconds to open a block; a sine does it at once                            |

## Known mistakes

- There are only a few pictures for each trade (two for `lunch` and for `vacant`), so one comes back within a street.
- The pictures hold about 80 pixels a metre. They are soft from less than 3 m away.
- Reflections and lamps in them belong to the day of their own photo.
- Colours of goods, awnings and boards are invented.
- Awnings are placed by chance, not from the block's photos (`reading.photo.awnings` is there to be used).
- Sheds, ships and river are all invented; no photo or map in the store shows them. The sheds share one plan and differ in paint, height and head.
- Shop goods are still soft close by.
