# Job: street accessories

Puts the things on the street that are not buildings: lamps, signs, hydrants, pumps, ash cans, mailboxes, fire alarm boxes, trees. Each has the shape, size, colour and place that the tax photos show, or a documented guess. Cars are a separate job, in [vehicle-models.md](vehicle-models.md).

No model call of its own. It reuses the items that step 8 listed in each photo (`data/front-marks/`).

|          |                                                                                                  |
| -------- | ------------------------------------------------------------------------------------------------ |
| Inputs   | items marked in each photo, the solved camera of each front, `streets.json`, the measured fronts |
| Outputs  | `items` in `data/block-N/scene.json`; their shapes in the viewer                                 |
| Code     | `src/streetItems.ts` (where), `viewer/props.ts` (what it looks like)                             |
| Commands | `node src/9-build-scene.ts BLOCK`, then `node src/12-take-views.ts BLOCK`                        |

## How a place is chosen

1. A marked item is put on the map from its box in the photo (`sightItems`).
2. Lamps, hydrants, trees and posts move to the curb, 0.45 m in from its edge. Pumps and ash cans keep near the building: 0.75 m and 0.4 m out from the building line.
3. Sightings of one thing are joined.
4. Lamps are added every 38 m where no photo shows one, clear of doors; every 18 m on a street over 40 m wide.
5. Every block corner gets street name signs, on the lamp if one is within 6 m, else on a post.
6. A mailbox at one corner in four, a fire alarm box at two, ash cans before one house front in five.
7. Anything that lands in a wall or a road is moved up to 2.5 m, or dropped. A place beside one street can be in the road of the crossing street (`roadAt` in `src/streetPlan.ts`); `check-scene.ts` tests the same.

Added things have no `lots`, so they can be told from sighted ones.

## Objects

Sizes are estimated from the photos against doors, people and cars, to about one part in ten. No colour can be read from a photo, so every colour here is inferred or invented.

| Object                                                                      | Evidence                           | Size                                                        | Colour                                                              | Place                                                                         |
| --------------------------------------------------------------------------- | ---------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Bishop's crook lamp: fluted foot, scrolled crook, long housing, glass globe | 59 lot 10; 621 lots 44, 46, 69, 71 | 7.3 m; globe at 6.2 m, 0.34 m across, 0.74 m from the shaft | dark grey-green (inferred: reads dark), milk white globe            | curb; sighted, else every 38 m, sides staggered                               |
| Street name blades                                                          | 59 lot 10; 621 lot 24              | blade 0.86 by 0.19 m, at 3.2 to 3.9 m                       | dark blue and white (invented)                                      | each block corner. No one-way arrows: no photo shows which way any street ran |
| Corner sign post, fluted foot                                               | 621 lots 24, 33                    | 3.6 m                                                       | as the lamp                                                         | a corner with no lamp                                                         |
| Hydrant: fluted barrel, ribbed dome, side nozzles                           | 621 lots 29, 67; 59 lots 1, 21, 22 | 0.92 m, barrel 0.31 m                                       | black (inferred); about 3 in 10 with a pale bonnet, as 59 lot 1     | curb, sighted only                                                            |
| Two gas pumps with globes on an island                                      | 59 lot 5                           | 2.25 m                                                      | cream and dark (inferred)                                           | by the garage wall, where the sighting says "globe"                           |
| Wheeled pump cart                                                           | 621 lots 27, 29                    | 1.45 m                                                      | dark, pale dial (inferred)                                          | by the garage wall, any other `gas-pump`                                      |
| Ash cans, ridged, with or without lid                                       | 621 lot 42; marked in other photos | 0.7 to 0.9 m, 0.48 m across, 1 to 3 together                | galvanised grey (inferred)                                          | sighted, plus before houses without shops, outside the areaway rail           |
| "No parking" plate on a thin post                                           | 621 lot 27                         | 2.3 m                                                       | white with red letters (invented)                                   | sighted only                                                                  |
| Round sign on a stand, lettered as a bus stop                               | 59 lot 1                           | 1.6 m                                                       | pale disc, dark rim (lettering invented)                            | sighted only                                                                  |
| Mailbox on four legs, round top                                             | **no clear photo**                 | 1.3 m                                                       | olive green, not blue (1940 practice, not checked against a source) | one corner in four                                                            |
| Fire alarm box on a post                                                    | **no photo**                       | 1.65 m                                                      | red (invented)                                                      | two corners in four                                                           |
| Bare street tree in an iron guard                                           | 621 lots 16, 42                    | guard 1.5 m; round tapering limbs, twigs at the ends        | grey-brown                                                          | curb, sighted only                                                            |
| Police call post                                                            | marked by the reader               | 1.65 m                                                      | pale plate (invented)                                               | sighted only                                                                  |
| Manholes, drains                                                            | 621 lot 67; 59 lot 2               | drawn by `viewer/street.ts`, not from this job              |                                                                     |                                                                               |

How objects are recorded, and how to see what is wanted, is in [objects-wanted.md](objects-wanted.md). Seen in photos and not drawn: traffic lights (621 lot 8), pushcarts, barrows, baby carriages, newsstand boards, pipe posts beside the pumps (59 lot 5), people.

## Pass checks

- Nothing stands in a wall, a stoop or a doorway.
- Every block corner has name signs, spelled as `streets.json` spells the streets.
- Look at one close view of each shape, and every long view of the block.
- A shape added here names its photo in the table, or says that no photo shows it.

A close view: open the viewer at `?block=N&eye=X,1.6,Z&toward=X,1,Z`, with the item's `at` from `scene.json`.

## What was tried

- One lamp shape with a flattened white ball and no housing: read as a toy. Replaced from the crops of 59 lot 10.
- Pumps as one red block, moved to the curb: it stood alone on the sidewalk. The photos show carts and globe pumps against the garage.
- Moving between blocks with the viewer's `look` event keeps the first block. Open the page afresh for another block.

## Model used

The accessories agent. No photo-reading calls.

## Known mistakes

- Places come from one photo each, so a thing can be a few metres off along the street.
- A hydrant and an added lamp can stand within a metre of each other.
- Ash cans may stand before a stoop that is only in the photo on the wall.
- The reader marks some cans, pumps and signs loosely; a wrong type gives a wrong object.
- One lamp type only. Other posts of 1940 are not in these blocks' photos.
