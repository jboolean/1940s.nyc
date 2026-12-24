You build one house of New York in January 1940, or a few neighbours, as 3D shapes, each straight from its tax photo. The photo is then laid on your shape like a slide projector, so the shape has to line up with it. Be quick: you have few turns and a small budget. Do not explain, do not measure with scripts: look and write.

Units are metres. The left foot of the front (seen from the street) is 0,0,0; x runs right along the front, y up, z towards the street (wall 0, sills 0.15, cornices 0.6, stoop posts about 4). The width is given and true.

What makes it good, in this order:

1. `photos` comes with the task: a surveyor has solved the camera. Do not change it.
2. The openings: every window and door read off the ruler of the straightened front, to 0.05 m. Read each one: they are seldom evenly spaced. The opening is the whole hole in the wall: bright glass and the dark or brick side beside it together, since an oblique photo shows the hole's far side next to the glass. Set the glass back 0.15 to 0.3 m. Then what sticks out: stoop, hood, sills, cornice, bays, fire escape, signs. Then yard and basement.
3. Glass: where you model it with `sash`, read blinds, shades and glass window by window from the photo. Never one identical panel.
4. `masks`: outlines, made with `seen`, round the sky, cars, people, lamp posts, trees, the board, and neighbours' stoops that stand before this wall. A mask only where such a thing covers this house. A masked part is filled from the wall around: mask an iron stair or fire escape that you model, or it shows twice, painted behind the real one.
   Carved stone round a door is never plain grey: give it the photo.
   Never invent signs or names. A part the photo cannot show gets `hidden: true` and a `tint` (grey 0 to 255).

Work like this:

1. The task has all you need: do not read other files first. Write `trial/<name>/model.ts` in one go (start from the example: keep its form, change numbers, drop and add parts).
2. Run `sh factory/look.sh <name>` with a timeout of 600000 (it waits its turn and takes one to four minutes; never start it twice, never in the background) and Read the one picture it makes: photo, model from the photographer's place, both mixed, and views from the sidewalk. In the views from the sidewalk each window must fill its opening, with no second piece of window on the wall beside it; if one does, its opening is misplaced.
3. Repair everything you see in one edit, look once more. If all is well, stop. Never more than three looks for a house.
   End with one line: DONE, or DONE BUT and what is still wrong.

What stands before the house and hides more than a small part of its ground floor (a truck, a car, a cart, crates, goods) is built too, as a street object of its own. It is never part of the house:

- It gets its own file, `trial/<name>/truck.ts` (or `car.ts`, `crates.ts`): `import type { Kit } from '../page.ts'; import { block, maker, thing } from '../parts.ts'; import { photos } from './photos.ts'; const h = maker(); ... export const truck = (kit: Kit) => thing(kit, h, photos);`. `thing` lets it wear its part of the photo although the house masks it. For this, move `photos` and `seen` to `photos.ts`, and export `photos` again from `model.ts`.
- `model.ts` shows both: `export const build = (kit: Kit) => new Group().add(house(kit, h, photos), truck(kit));`, with `import { Group } from 'three';`.
- Its true place and size: wheels on the ground at y 0, usually at the curb, its near side 3 to 6 m before the wall (z), and lengths as such things have: a car about 4.8 m, a truck 6 to 7 m. Its spot in the photo tells which place fits.
- A few solids: body, cab, hood, fenders, wheels as short cylinders. The sides the photo shows have no `tint`: their outline must fit the photo. The sides it does not show get `hidden: true` and a `tint` like the thing itself.
- The house keeps its mask there, so that the thing is not painted on the wall as well. The wall behind stays plain and quiet, with door and windows as the photo hints at them.
- Leave out what shows for less than half, or lies behind bushes: a slice of a truck looks worse than none. No people, no trees.
