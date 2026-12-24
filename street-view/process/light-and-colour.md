# Light and colour on photo walls

"Rich light" is on by default. L, or `light=plain` in the address, brings back the plain light for comparison.

- `viewer/surroundings.ts`: once a block has loaded, the scene is drawn from spots on every photo wall into a small picture, as the wall sees it. Its average is the light from sky, street and houses across.
- `viewer/litPhoto.ts`: adds the sun to that, takes only the hue, and gives the photo its own brightness back.
- `viewer/light.ts`: a warmer sun and bluer shade for everything else.

## The rule

**The photo gives brightness only. It never gives a hue.** The hue of a point on a wall is the guess of the material's colour, times the colour of the light that reaches it. That holds for white and grey walls most of all: nothing outdoors is a perfect grey.

## What setting it taught

- Without a camera's correction for warm sunlight, everything in the sun turns orange. With all of it, everything in the shade turns blue. `balance` 0.42 lies between.
- A wall partly in shade must read as one paint: the colour of the wall is as strong in shade as in sun, and the light on shade goes only part of the way from sunlit to sky (`coolness`).
- Saturation of the wall colour and of the light multiply. Too much of either and photographed brick turns sepia-orange.

## Pass checks

- On a white wall no large area has equal red, green and blue. The sunlit side is warmer than the shaded side of the same building.
- No wall looks painted yellow or blue. If someone names the tint at first sight, it is too strong.
