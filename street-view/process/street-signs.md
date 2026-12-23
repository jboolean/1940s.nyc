# Job: street signs

Puts the street names up as they were in January 1940. They also help people find their way, so every crossing has them.

## Which sign goes where

| What stands at the corner           | Sign                                                                                | Seen in                   |
| ----------------------------------- | ----------------------------------------------------------------------------------- | ------------------------- |
| Tall lamppost                       | humpback plate in an iron frame: the street below, the crossing street in the hump  | block 59, lots 10, 25, 39 |
| Short iron post made only for signs | two flat framed plates, one above the other at right angles, no hump, a spike above | block 621, lots 24, 33    |

Tall lampposts had the humpback signs: [Forgotten New York](https://forgotten-ny.com/2016/02/manhattan-bronx-classic-humpback-street-signs/) says so too. That the flat plates belong to the short post is seen at **one corner only**, Bleecker and Charles. Which corners had which post is not known from any source; look at the photos of each block.

- Names hang at two corners of a crossing, diagonally across from each other (same source). Lots 10 and 39 agree.
- Each corner has a pair at right angles (same source). Our photos show one plate for each lamp; the other could be edge-on.
- The arrow's shape, block capitals and rivets follow a photo by Weegee of two of them, sent by the owner (`weegee-one-way` in `data/sources.json`). The rivets sit in pairs beside the pole; how many a real one had is not certain.
- On a lamp the arrow hangs from the name sign on two iron straps and clears the pole (lots 10 and 39). On the short post its middle is bolted across the pole; the bands that hold it there are assumed.
- No two hang alike. The owner looked at many pictures: signs were turned on their poles, crooked and bent. Each gets its own small turn and tilt, and about one arrow in three is bent, in a smooth curve along its length, never folded across. The amounts are guesses.
- A one-way arrow of the Police Department goes up only where a photo shows the way of traffic. Today's directions are no evidence.

## For a new block

1. In the photos, look at every lamp, `street-sign` item and post at a corner, enlarged.
2. Write `data/block-N/street-signs.json`: `stand` (`lamp` or `post`, for corners without a lamp close by), `why`, `seen` (corners where a photo shows a sign, as "street | crossing street"), and `oneWay` with the compass direction and the photo. Turn left and right in the photo into a compass direction by where the camera stood.
3. Run `node src/place-objects.ts N` and look at each corner.

No agent of its own is needed. The one that reads the photos notes the post and the arrows; code does the rest (`src/streetSigns.ts` where, `viewer/streetSigns.ts` what it looks like).

## Sizes and colours

- Humpback plate: 22 inches wide (same source); in its frame 0.65 m, which fits lot 10 against the height of the lamp. It hangs about 4.4 m up, measured in lots 10 and 39.
- Post: about 3.4 m to the tip, plates 0.6 m wide, measured in lot 24 against the plate width and in lot 33 against a man beside it.
- Deep blue enamel with white letters, from pictures of signs that still exist. The blue of the flat plates is assumed.

## The lettering

It was drawn for these signs and never sold as a typeface. `data/sign-letters.json` holds its outlines; `src/signLetters.ts` sets a line. Long names get narrower letters, not lower ones, as on the real signs. Spaces between letters follow the shapes of each pair.

How the letters were made, once and for all (`trials/sign-letters`):

1. Letters traced from a picture of eight real signs that the owner sent
2. The clearest ones put on one sheet
3. An image model redrew that sheet clean and added J, Q, X, Z, & and the missing figures (`font-sheet.prompt.md`; three models tried, $0.24)
4. Code traced the chosen sheet, `font-sheet.png`

J, Q, X, Z, 3, 5, 6, 8 and 0 are the model's invention in the same style. Drawing the letters from geometry in code was tried first and looked wrong.

"ST." is left out after a number in the hump: W. 4. Names of today that are later than 1940, such as Avenue of the Americas (1945), must not appear.

## Not known

The name and maker of the short post, how many corners had it, and the arrows of all streets but Washington, Bleecker and Charles.
