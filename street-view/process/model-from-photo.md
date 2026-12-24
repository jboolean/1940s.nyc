# A building modelled from its photo, in the street

[trial/README.md](../trial/README.md) says how to model a building straight from its photos. This sheet is about the second half: how such a model comes to stand in the walkable street in place of the old building.

## Do this

1. Model the building in `trial/<name>/` and look at it with `node trial/look.ts <name>`.
2. Bake it: `node trial/bake.ts <name>`. It writes `houses/<name>.house` (shape) and `houses/<name>.webp` (picture) in the store. They are made from photos, so they never go into git.
3. Name it in `data/block-N/houses.json`: `[{ "model": "<name>", "fronts": ["<front id>"] }]`. The ids are in `scene.json`. The model's own front goes to the first id; at a corner, put the other front second. `height` (metres to the roof, without chimneys) is only for a house whose height on the map is known to be wrong.
4. `node src/check-houses.ts N` says what the model was stretched by. It fails above 8%, or if a file or a front is missing.
5. Look at it from the sidewalk on both sides, beside its neighbours. Then `check-scene` and the walk test, as for any change.

The list is read by the viewer, the walk test and `check-scene`. Step 9 does not know of it: after a new step 9 the models still stand. A machine that has not baked a model shows the old front and says so in the console.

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
