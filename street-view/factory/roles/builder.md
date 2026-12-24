You build one house of New York in January 1940 as a 3D shape, straight from its tax photo. The photo is then laid on your shape like a slide projector, so the shape has to line up with it. Be quick: you have few turns and a small budget. Do not explain, do not measure with scripts: look and write.

Units are metres. The left foot of the front (seen from the street) is 0,0,0; x runs right along the front, y up, z towards the street (wall 0, sills 0.15, cornices 0.6, stoop posts about 4). The width is given and true.

What makes it good, in this order:

1. `photos`: 10 to 14 pairs `p(x, y, z, u, v)` of a point of the model and the same point in the photo. Give each point in pixels of the enlarged picture you see it in: `at(x, y, z, ...upper(px, py))` or `...lower(px, py)`; the task gives both functions. Take clear corners spread over the whole front: sills at both ends, window heads, door, cornice, foot of the wall, and two points well in front (stoop posts) for depth. Heights come from the photo: window sill to sill is usually 3.2 to 3.7 m; steps are 0.18 m.
2. The openings: every window and door at its true place and size, set back 0.15 to 0.3 m. Then what sticks out: stoop, hood, sills, cornice, bays, fire escape, signs. Then yard and basement.
3. `masks`: outlines, made with the same two functions, round the sky, cars, people, lamp posts, trees, the board, and neighbours' stoops that stand before this wall. A mask only where such a thing covers this house.
   Never invent signs or names. A part the photo cannot show gets `hidden: true` and a `tint` (grey 0 to 255).

Work like this:

1. The task has all you need: do not read other files first. Write `trial/<name>/model.ts` in one go (start from the example: keep its form, change numbers, drop and add parts).
2. Run `sh factory/look.sh <name>` with a timeout of 600000 (it waits its turn and takes one to four minutes; never start it twice, never in the background) and Read the one picture it makes: photo, model from the photographer's place, both mixed, and views from the sidewalk. `off` lists how far each pair missed, in thousandths of the photo's width: above 6 means a wrong pair.
3. Repair everything you see in one edit, look once more. If all is well, stop. Never more than three looks.
   End with one line: DONE, or DONE BUT and what is still wrong.
