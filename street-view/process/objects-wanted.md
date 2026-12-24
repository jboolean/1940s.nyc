# Street objects: records, places and what to make next

Every object seen in a photo has a record of its own, and so has every object on the map. No list of them is written by hand.

| File                            | One line is                                                                                           |
| ------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `data/block-N/sightings.jsonl`  | one thing seen in one photo: type, words, where in the photo, what became of it, why, which placement |
| `data/block-N/placements.jsonl` | one object at one place: type, latitude, longitude, street, seen or assumed, who decided, why         |
| `data/object-types.json`        | one type: which to make first, whether a model exists, notes                                          |

A sighting is `placed`, `joined` (another photo shows the same thing), `waiting` (it should be placed and could not be; `reason` says why) or `ignored` (not wanted in the scene). Step 9 writes both files each time. It places objects without a model too, so that they are ready when the model comes. The street leaves those out; the viewer marks their places (K), from `data/block-N/markers.json`. Step 9 and `place-objects` write that file; `node src/write-markers.ts 621` writes it again from the records.

## See what is wanted

    node src/objects-db.ts
    node src/objects-db.ts "SELECT id, lot, what, reason FROM sightings WHERE type = 'tree' AND outcome = 'waiting'"

This joins all blocks in one SQLite database. The database is made from the files each time and can be deleted. If the city outgrows files, the same three tables go into a real database.

## Decide where something goes

    node src/place-object.ts 621 add tree 40.7343 -74.0065 "bare, iron guard" "seen in lot 16, left of the door"
    node src/place-object.ts 621 move <placement> 40.7343 -74.0065 "it stood in the stoop"
    node src/place-object.ts 621 leave-out <placement> "seen twice"

Set `DECIDED_BY=owner` for what the owner decided. No build changes a decision; step 9 only works around it. To see the change without building the block again, which takes minutes:

    node src/place-objects.ts 621

## At the end of a block

Go through what is `waiting`, by the order of the types. Place it by hand from the photo and the map, or mend the code if many wait for the same reason.

Nothing has been bought. Build or buy is decided for each type later. Vehicle prices are in [vehicle-models.md](vehicle-models.md).
