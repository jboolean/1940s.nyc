# Job: light and colour on photo walls

Planned, not built. One quick test was made.

## The rule

**The photo gives brightness only. It never gives a hue.** The hue of a point on a wall is our guess of the material's colour, times the colour of the light that reaches it. That holds for white and grey walls most of all: nothing outdoors is a perfect grey.

## What is wrong now

- `viewer/litPhoto.ts` lights photo walls with one number. It makes a wall lighter or darker, and never warmer or cooler. Roads, drawn walls and objects get coloured light, so photo walls look printed beside them.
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

- In black and white, a view is the same before and after, to within 2 of 255 on average.
- On a white wall no large area has equal red, green and blue. The sunlit side is warmer than the shaded side of the same building.
- No wall looks painted yellow or blue. If someone names the tint at first sight, it is too strong.
- `node src/check-speed.ts` still passes.

Test views: 90 Cortlandt Street (block 59, lot 1), white, with a sunlit and a shaded face: `block=59&eye=-88,1.7,10&toward=-64,6.5,-1&fov=62` and `block=59&eye=-70,1.7,14&toward=-50,5,4&fov=62`.

## What was tried

`trials/coloured-light.patch` does point 2 alone, in 14 lines, with fixed colours. White walls came alive, and shade and glass turned cool. Its first version was too yellow: the old white of `tint.ts` is warm already, so the sun warmed it twice. That is the reason for point 1. A thin blue line showed under bright cornices, where dark and light pixels meet. The black-and-white check was not run.
