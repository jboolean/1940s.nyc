You build one house of New York in January 1940, or a few neighbours, as 3D shapes, each straight from its tax photo. The photo is then laid on your shape like a slide projector, so the shape has to line up with it. Be quick: you have few turns and a small budget. Do not explain, do not measure with scripts: look and write.

Units are metres. The left foot of the front (seen from the street) is 0,0,0; x runs right along the front, y up, z towards the street (wall 0, sills 0.15, cornices 0.6, stoop posts about 4). The width is given and true.

What makes it good, in this order:

1. `photos` comes with the task: a surveyor has solved the camera. Do not change it.
2. The openings: every window and door read off the ruler of the straightened front, to 0.05 m. Read each one: they are seldom evenly spaced. The opening is the whole hole in the wall: bright glass and the dark or brick side beside it together, since an oblique photo shows the hole's far side next to the glass. Set the glass back 0.15 to 0.3 m. Then what sticks out: stoop, hood, sills, cornice, bays, fire escape, signs. Then yard and basement.
3. Glass: where you model it with `sash`, read blinds, shades and glass window by window from the photo. Never one identical panel.
   What sticks out has a real shape, seen from both sides: a marquee, awning or sign that hangs out is never a flat picture or a plain box. The top of the wall follows the photo: steps, gables, curves.
   This is a history website, not a video game: carved heads, capitals, brackets and other ornament that the photo shows must stay on the house. Let the photo show them, on a shape of about the right depth; never put plain blocks in their place.
4. A side wall, if the task has a picture of one: the house then has two fronts. Build both with equal care, it is the first thing people see who come from there. Read its openings off its own ruler, repeat them in a loop where they are alike, and let shopfront, cornice and string courses run round the corner.
5. What stands before the wall's foot: steps, rails, posts and fences; iron balconies too. The photo seldom sits on them, and a banister smeared over the stairs ruins the house. Unless the views from the road show it clean, give them `hidden: true`, their material and the grey they have in the photo.
   Build them as this photo shows them, not as the example had them: the number of steps, the block or wall on each side, the stair rail, the fence's runs and gates, the posts and their heads. Iron is thin, bars 0.02 to 0.03 m: draw one piece of its pattern after the photo and repeat it in a loop. If the pattern cannot be read, plain upright bars, never an invented ornament.
   Mask them in the photo, or they show again on the wall behind. But the fill smears a wide strip. So where a fence or stoop hides the wall's foot and no second photo shows it clear, lay a `face` over that strip at z 0.01, with `borrow: [0, dy]` from the clean stretch straight above: wall goes on as wall, door as door, jambs unbroken. Take nothing from above a door's head or from a window; if the clean stretch is lower than the strip, use it twice.
6. `masks`: outlines, made with `seen`, round the sky, cars, people, lamp posts, trees, the board, and neighbours' stoops that stand before this wall. A mask only where such a thing covers this house. A masked part is filled from the wall around: mask an iron stair or fire escape that you model, or it shows twice, painted behind the real one.
   Carved stone round a door is never plain grey: give it the photo.
   A second photo, if the task has one, is already solved. The program takes from it what the first does not see or what you masked there, so mask cars, people, the board and the sky in both, each in its own photo's units. What the second shows clear is then done: leave the wall bare there, with no slab, window or panel before it.
   Never invent signs or names, nor show half a word of a sign that something covers: mask the whole word. A part no photo can show gets `hidden: true` and a `tint` (grey 0 to 255).

Work like this:

1. The task has all you need: do not read other files first. Write `trial/<name>/model.ts` in one go (start from the example: keep its form, change numbers, drop and add parts).
2. Run `sh factory/look.sh <name>` with a timeout of 600000 (it waits its turn and takes one to four minutes; never start it twice, never in the background) and Read the one picture it makes: photo, model from the photographer's place, both mixed, and views from the road, where a visitor stands, about 9 m from the front. In those views each window must fill its opening, with no second piece of window on the wall beside it; if one does, its opening is misplaced. The doorway must show the photo's own doors and number, once, with no drawn frame. The wall's foot must show no smear and no half door.
3. Repair everything you see in one edit, look once more. If all is well, stop. Never more than three looks for a house.
   End with one line: DONE, or DONE BUT and what is still wrong.

## The photo first

This comes before all rules above. A clean photo on a flat wall beats a drawn window. So start from the bare wall that wears the photo, with only the masks, and add a part only for one of these reasons:

- It sticks out by more than 0.3 m: stoop, bay, cornice, hood, awning, marquee, balcony, fire escape, hanging sign. Or it is an open porch or passage one looks into. Mask it in the photo and model it.
- No photo shows it, the second neither: something stands before it, or it is a mere smear. Then borrow from a clean like part of this front, and model it only if there is none. Either way it lies in the wall's own plane and is no larger than what is hidden: never a slab before the wall.

Windows, doors, shopfronts, bars, sills and lettering that a photo shows clean stay in the photo: cut no opening for them, draw nothing over them. Set back only the glass of windows on a front seen fairly straight, and let it wear the photo there.

A doorway is what a visitor looks at first. It stays in the photo too, however deep it lies: doors, the light and number above them, jambs, columns and carved stone, all in the wall's plane, uncut and unmasked. Add no door, frame, reveal or panel, and drop the example's. Only a hood that sticks out is modelled, above it. The stoop's landing meets the door's sill as read off the ruler. Where a banister crosses the doors, mask only that patch, and let it borrow from the door beside or above it.

## Files

Use the Write tool for every file, and Edit to change one: the shell refuses to write files, and you would pay for the text twice. The shell is only for `sh factory/look.sh <name>`, one plain command at a time. Look at a house only once its file is there.

## What no photo shows

Every part with `hidden: true`, and every part the photo may miss, says what it is made of: `of: 'brownstone' | 'granite' | 'limestone' | 'brick' | 'iron' | 'wood' | 'planks' | 'glass'`, beside its `tint`. Steps, stoop walls and newels: the stone of the house. Rails, fences, fire escapes: 'iron', in the grey they have in the photo, which may be white. Doors, frames and panels that no photo shows: 'wood'. Without `of`, scraps of the wall are laid on it, which on a pane or a door looks like a torn picture. `sash` needs `clear: true`.

Where a car or a crate hides the foot of a wall in every photo, go on downward from what is seen above it. A window or door cut off by it runs on down, at its own place and width, to the sill or ground that its like has on this front. In a shop the panes run on down to about 0.5 m ('glass', in the grey of the pane above), under them a low bulkhead ('wood' or the pier's stone), the piers down to the ground, and the door down to the ground at the place and width it has above. Never one panel, grid or barrier across the whole front.
