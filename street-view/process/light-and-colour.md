# Job: light and colour on photo walls

Points 2, 3 and most of 4 below are built. Points 1 and 5 are not.

## What is built

"Rich light", on by default. L, or `light=plain` in the address, brings back the old light for comparison.

- `viewer/surroundings.ts`: once a block has loaded, the scene is drawn from four spots on every photo wall into a picture of 20 by 20 pixels, as the wall sees it. Its average is the light from sky, street and houses across. It is worked out in the browser on loading, not stored.
- `viewer/litPhoto.ts`: adds the sun to that, takes only the hue, and gives the photo its own brightness back. Shade that is within the photo gets no sun. The settings are in `RICH`.
- `viewer/light.ts`: a warmer sun and bluer shade for everything else, also in `RICH`.
- `viewer/materials.ts`: drawn brick and stone get a little more of their own colour (`RICH_WALL`), so that they stand nearer to the photographed walls beside them.

What setting it taught:

- Without a camera's correction for warm sunlight, everything in the sun turns orange. With all of it, everything in the shade turns blue. `balance` 0.42 lies between.
- **A wall partly in shade must read as one paint.** Shade once took the hue of sky and street alone, and a stronger colour of its own. A cream wall then turned teal-green below the edge of a shadow. Now the colour of the wall is as strong in shade as in sun, and the light on shade goes only part of the way from sunlit to sky (`coolness`). On Bleecker Street the hue of one cream wall was 36 degrees in the sun and 64 in shade; it is now 36 and 35, with less saturation in shade.
- Saturation of the wall colour and of the light multiply. Too much of either and photographed brick turns sepia-orange beside drawn walls.
- Shade on photo walls is deeper than in the plain light, so black and white is a little darker there too: 2 to 8 of 255 on average in the four test views.
- Known faults: a thin pale blue line under some bright cornices; drawn walls without a photo get the coloured sun and sky but no light from the houses across.

## The rule

**The photo gives brightness only. It never gives a hue.** The hue of a point on a wall is our guess of the material's colour, times the colour of the light that reaches it. That holds for white and grey walls most of all: nothing outdoors is a perfect grey.

## What is wrong now

- In the plain light, `viewer/litPhoto.ts` lights photo walls with one number. It makes a wall lighter or darker, and never warmer or cooler. Roads, drawn walls and objects get coloured light, so photo walls look printed beside them.
- `src/tint.ts` mixes the guessed colour into the picture during step 9, and turns every light part into the same old white. The viewer cannot take the two apart again.
- Glass in photos mirrors two fixed colours, not the sky and street that are there.

## What to do, in this order

1. **Keep the two apart.** Step 9 saves a grey picture and a small colour map of the parts (wall, trim, shop, sign). The viewer multiplies them. Colours can then be changed without building again, and black and white is the photo itself.
2. **Give the light a colour.** Sunlit wall: warm. Shade: blue from the sky. Low on the wall: warm light off the street. Dark parts of the photo, such as under a cornice, lean to the sky. Divide each hue by its own brightness, so that the photo's greys stay as they are.
3. **Take the colour from the surroundings.** The usual way in games: at points along each street, about every 10 m, draw the scene in all directions once into a very small picture, and light nearby walls from it. A white wall across from red brick then turns slightly red. Made once for each block, stored as a small file, and nearly free to draw.
4. **Let glass mirror** those same pictures.
5. **Break up flat paint.** White paint over brick is uneven: soot under sills, rust below iron, bricks that show through. Vary the guessed colour a little, slowly over metres and from brick to brick.

## Who does the lighting

The engine, for every wall by the same rules. No building is ever painted by hand. The scene already has a sun, a sky and shadows that the engine works out while drawing. Photo walls were left out of it because each photo holds the light of its own day, and lighting it again would light it twice.

The better way is to take the photo's own light out first, as far as possible: even out the slow change from light to dark across a wall, and lift the shadows that the reader reports. Then the engine can light photo walls like all others, and moving the sun changes them too. Hard shadows, such as under a cornice, cannot be taken out fully. Overcast photos need little; sunny ones the most. Try it on two overcast and two sunny photos before choosing it over points 2 and 3 alone.

## Pass checks

- In black and white, sunlit walls are the same before and after. Only shade may be deeper.
- On a white wall no large area has equal red, green and blue. The sunlit side is warmer than the shaded side of the same building.
- No wall looks painted yellow or blue. If someone names the tint at first sight, it is too strong.
- `node src/check-speed.ts` passes at the end of the block.

Test views: 90 Cortlandt Street (block 59, lot 1), white, with a sunlit and a shaded face: `block=59&eye=-88,1.7,10&toward=-64,6.5,-1&fov=62` and `block=59&eye=-70,1.7,14&toward=-50,5,4&fov=62`.

## What was tried

A trial patch did point 2 alone, in 14 lines, with fixed colours (in git history as `trials/coloured-light.patch`). White walls came alive, and shade and glass turned cool. Its first version was too yellow: the old white of `tint.ts` is warm already, so the sun warmed it twice. That is the reason for point 1. A thin blue line showed under bright cornices, where dark and light pixels meet. The black-and-white check was not run.
