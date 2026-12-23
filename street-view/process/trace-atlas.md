# Job: trace lots from the 1930 atlas

Gives an outline to each lot whose 1940 building has no footprint of its own today.

## Input

- the lot list printed by `node src/4-build-outlines.ts BLOCK`
- the atlas image, `atlas/BLOCK.png` in the store
- its top left corner, `atlas/BLOCK.json`, which becomes `origin`

Trace a block with no surviving building in full. Also trace a lot that has since absorbed a neighbour you are tracing, such as lot 24 on block 621.

## Output

`data/block-BLOCK/atlas-trace.json`, in the `AtlasTrace` format in `src/types.ts`. For each lot:

- `ring`: the building's corners in image pixels. The first two are the ends of the front on the lot's recorded street. Do not repeat the first corner at the end.
- `frontageFeet`: the printed length of that front
- `stories`: the printed mark, for example `4S`
- `name` and `note`: only where the atlas or the shape needs them

Give neighbours exactly the same pixel for a shared corner.

## Reading the atlas

| Mark                                  | Meaning                                                | Checked against                                                   |
| ------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------- |
| number with a line under it, `3`, `5` | storeys                                                | PLUTO floors, and the photos                                      |
| `S` after it, `4S`                    | with a shop                                            | the photos                                                        |
| `B` after it, `3B`                    | with a half-sunk basement, which the number leaves out | the photos and PLUTO floors                                       |
| number in a circle                    | depth of the building in feet                          | PLUTO building depth, for example lots 13, 40 and 44 on block 621 |
| small number on a side, `25.6`        | length in feet and inches                              | scale of the map                                                  |
| larger number inside the lot          | tax lot                                                | the database                                                      |
| number in the street beside the lot   | house number                                           | the database                                                      |
| pink                                  | brick or stone building                                | the photos                                                        |
| buff or white                         | open ground                                            | the photos                                                        |

## How to work

Crop the image to about 500 pixels square, enlarge it about three times, and draw a labelled grid every 50 pixels. Read the corners off the grid. Whole-block views are too coarse.

## Pass checks

Step 4 makes these:

- each front is within 15% of its printed length
- no two outlines overlap by more than 2 square metres
- every photographed lot has an outline

Then open the check image that step 4 names. Blue is traced and green is a city footprint. Both should follow the printed lines.

## Known mistakes

- The atlas is about ten years older than the photos. Lots may have merged since. On block 59, the building at 81 Dey St is recorded as lot 10, and in its photo it also covers lots 11 to 14.
- Houses may have been pulled down since. If the photos show a gap, name the lots under `cleared` in `corrections.json`. On block 289 these were lots 18 and 19, by then a filling station.
- The city's ground heights include bridges. The approach of the Manhattan Bridge made a hill of 18 m on Division Street. Step 9 now drops heights that stand far above their neighbours (`withoutBridges` in `src/layGround.ts`). A ramp that starts gently has to be named under `ramps` in `corrections.json`: compare the slope of the streets with the photos.
- Lot numbers can change. Lot 7 on block 59 is printed as 6.
- The atlas lies about 3.5 m from the true position near block 621. Step 4 measures and corrects this, so trace what is printed. It needs at least 8 old buildings that still stand. If the block has fewer, it uses those of the blocks around it: on block 289 one lone building had put the atlas 8 m off.

## Model

Opus 5.6, working interactively, traced both pilot blocks: 43 lots. All passed on the first or second try. No cheaper model has been tried, and the tokens were not measured. Try Sonnet on the next block, and compare it with a pilot trace first.

## Cost

Not measured. Both blocks were traced by Opus as part of a longer session. This is the next job to hand to a cheaper model or to code.
