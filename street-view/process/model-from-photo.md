# A building modelled from its photo, in the street

[trial/README.md](../trial/README.md) says how to model a building straight from its photos. This sheet adds how to do a whole row, and how such a model comes to stand in the walkable street in place of the old building.

## Do this

1. Model the building in `trial/<name>/` and look at it with `node trial/look.ts <name>`.
2. Bake it: `node trial/bake.ts <name>`. It writes `houses/<name>.house` (shape) and `houses/<name>.webp` (picture) in the store. They are made from photos, so they never go into git.
3. Name it in `data/block-N/houses.json`: `[{ "model": "<name>", "fronts": ["<front id>"] }]`. The ids are in `scene.json`. The model's own front goes to the first id; at a corner, put the other front second. `height` (metres to the roof, without chimneys) is only for a house whose height on the map is known to be wrong.
4. `node src/check-houses.ts N` says what the model was stretched by. It fails above 8%, or if a file or a front is missing.
5. Look at it from the sidewalk on both sides, beside its neighbours. Then `check-scene` and the walk test, as for any change.

Step 9 does not know of it: after a new step 9 the models still stand. A machine that has not baked a model shows the old front and says so in the console.

## Do a row quickly

With parts and cameras in place a further house takes about 6 minutes, the first about 15. Copy the shape of the work from `trial/b621-46` (cameras and four houses at 68-78 Perry Street).

1. Look first. For each lot, crop its best photo at full size (2800 x 4200; a photo's grid is 1000 x 1500, so grid = pixel / 2.8). Note what differs: bays, hoods, roof, door, stoop, yard edge.
2. One `cameras.ts` in the first folder: `PHOTOS` with pairs on one line along the row (x runs right; `LOT` gives each left foot), and `MASKS`. `row(LOT, PHOTOS, MASKS)` from `trial/row.ts` gives `shot(photo, lot, moreMasks)`. Start from a house that is already modelled: its pairs solve the camera within 2 px.
3. `node trial/measure.ts <folder> photo u v z ...` turns points of a photo into metres on the plane z (0 is the wall; sills stick out 0.15, cornices 0.6, stoop posts stand at 4.05). Read every window, sill and door from it instead of guessing. Widths come from the map, heights from here.
4. A model is then numbers and calls: `window`, `sill`, `run`, `band`, `door`, `stoop`, `fence` or `balustrade`, `basement` from `trial/parts.ts`; `body` and `course` from `trial/row.ts`. Commit each house.

## What it costs, and how to keep it low

On 24 December about $27 (list price) went in 25 minutes, and $17 of it on reloading the long memory of agents that had been stopped for hours. Modelling itself is cheap: under $1 a house where the photos show the fronts well.

- Start a **new agent on the smaller model** for each stretch of 3 to 6 houses, with this sheet and a short task, not the memory of an old one. Never wake an agent after a pause of an hour or more; let it write down what it knows before it stops.
- Two agents at a time at most. Say before a batch what it will cost, and measure it afterwards.
- The larger model only for what the smaller one failed at (theatre fronts, rows seen only at a grazing angle).

## What goes wrong

- Arcs of pale and dark beside windows, or a black strip by a door: the wall wears its neighbour's glass. The row's camera has drifted (far from the pairs it can be 0.7 m out). Give that house a camera of its own, `own(photo)`, with pairs on its own sills, arch tops and door, in its own frame; two posts of a neighbour's stoop give it depth. Aim: off under 5.
- A stoop that is small in the photo comes out blotched. Pass `stoop` a `donor`: the left foot, in this house's frame, of a stoop like 72's that the same photo shows well (it may be a house nobody models). `width`, `landing`, `steps`, `run`, `edge` and `sides: 'parapet'` give any size. `balustrade` takes a `donor` bay likewise.
- A basement as its own face, or in a plain tint, shows a line and a dull field. Make basement and wall one face, cut the low windows from it with `basement` (their glass borrows an upper window), and mask in the photo what stands before the foot of the wall.
- Mask the sky (above each cornice and roof), the black rim of the negative, cars, the surveyor's board, lamp posts and whatever stands before a house but is not part of its model. A neighbour's stoop painted on a wall is a missing mask.
- A part the photo cannot show (too thin, always behind something) gets `hidden: true`; a second photo that sees a front very aslant does more harm than good.
- A mansard needs walls at its ends and back up to its top, or the roof floats.

## What the bake does

- It draws every material as the model made it, but laid flat (`trial/bakePage.ts`). So any shader, any number of photos and any light works. A model may not count on the direction of view.
- Faces that hang together and look the same way become one piece of the picture: 72 pixels a metre at the front, 40 on sides, 34 on what lies level, 8 where nobody looks. The space between the pieces is filled from their edges, so nothing bleeds.
- Small and plain parts (bulbs, bars, letters) get no picture but a tone at their corners. All of it is one mesh and one material: one draw.
- It leaves out what lies further behind the front than its openings; the map's own body goes on there, whatever the shape of the lot. If a photo has points far down a side, the building is a corner and stays whole.
- The picture is grey. The viewer gives it the wall colour of the lot.

## How it is placed

- Left foot of the front on the front's `left`, square to its wall. Width and height are stretched to the map's, because the neighbours have their heights from the same source.
- Steps and railings that would leave less than 1 m of the sidewalk are drawn together. What is within 0.6 m of the wall, or above 4 m, keeps its depth.
- The old fronts, signs, fence and fire escape are not built. Nobody can walk through the new steps; nobody can climb them either, like all other stoops.
- The light is that of the photo. The scene adds only its shadows, as on photographed fronts. Very white walls are dimmed a little, or their brick would burn out.

## Known limits

- The F key (drawn fronts) leaves the models as they are.
- Glass does not mirror the sky, as it does on the other fronts.
- In colour everything takes the tint of the wall, signs and wares too.
- One model stands for one lot. Two lots can name the same model, but would show the same signs.
