# Scene rules

The scene is January 1940.

## Look

Closer to Google Street View than to a video game. Surfaces are photographic, with real grain and wear, natural exposure and a natural lens. No clean cartoon shapes and no bright toy colours. The same goes for roads, pavements and sky.

Every building with a tax photo wears it, on every face that any photo shows. A drawn front is only for a building or face that no photo shows, and it carries no invented signs. Drawn parts are blended into the photo.

Buildings keep their true shape: stepped and curved tops, curved fronts, bays, several faces, and signs that stand out from the wall.

Colour is the default. Black and white is always one key away and shows the photos' own greys.

## Deciding period questions

Decide small period questions from the date and the evidence. Record the decision and its source in the table below. Ask the project owner only about choices that change the whole look or the scope.

| Question                                | Decision                                                                                                        | Source                                                                               |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Ninth Avenue El on Greenwich St         | standing and in service                                                                                         | it closed on June 11, 1940; intact in the photos of block 59, lots 31, 34, 35 and 37 |
| Elevated highway on West St by block 59 | none                                                                                                            | absent from the West St photos of block 59                                           |
| Trees                                   | bare                                                                                                            | January; bare in the photos of block 621, lots 16 and 42                             |
| Snow                                    | none by default; dry streets                                                                                    | project owner; no snow was found in the photos of either block                       |
| Light                                   | one low winter sun in the west-south-west, soft shadows, a broken cloud sky, warm light bounced from the ground | January; side walls in shade must still read as brick, as in an ordinary photograph  |
| One-way arrows on corner signs          | only where a photo shows the direction                                                                          | [street-signs.md](street-signs.md)                                                   |
| West Street rails                       | none                                                                                                            | none in the paving in the photos of block 59, lots 1 to 7                            |
| West Street                             | 60 m to the bulkhead line; pier sheds with slips, water and ships beyond, all invented                          | 1930 atlas, block 59 sheet                                                           |
| Street widths                           | the atlas width, narrowed where the outlines on the two sides leave less                                        | 1930 atlas; `src/check-scene.ts`                                                     |
| Roads                                   | dry asphalt with faint repairs and fine cracks, or stone block; cast-iron manhole covers flush with the road    | tax photos 621-67 and 59-2 show the covers                                           |
| Where a street ends                     | a row of houses across it, and none invented on any road                                                        | so that no view runs out of city                                                     |

## Photo facts and building facts

The tax photos were taken over several seasons. Snow, leaves, awnings, people and vehicles are facts about the photo. They are stored under `reading.photo` and never drawn as part of the building.

## Construction years

Each record keeps two years: `construction_year` from the city's building footprints and the year built from PLUTO. Many are estimates, and they can disagree. A year never overrules the photo.

## Colour

The photos are black and white, so no colour is ever read from them. The record holds material, whether the wall looks painted, and lightness. Film shifts the brightness of some colours, reds most of all, so lightness is a guide.

Code picks the colour from one shared palette, `src/palette.json`. None of its entries has a cited source yet. Each colour is stored with its basis: `documented`, `inferred from material` or `invented`.
