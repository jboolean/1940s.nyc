# Job: keep the viewer fast

Keeps every view of a block light enough for an ordinary laptop. Run it once when a block is finished, or after a change that adds a lot to draw. Not after small changes: it is slow and heavy, and the owner asked for fewer runs.

No model reads anything for this job. The check is code. The work was done by Claude Opus 5.6 working as an agent.

## Inputs

| Input                                     | From                              |
| ----------------------------------------- | --------------------------------- |
| `data/block-N/scene.json`                 | step 9                            |
| Fixed views, both ways along every street | `src/views.ts`, `data/views.json` |
| Surfaces and sky, made small              | `node src/10-make-surfaces.ts`    |

## Output

Counts on the screen, and exit code 1 above a limit. Nothing is saved.

## Commands

Run in `street-view/`, with `STREET_VIEW_STORE` set.

1. `node src/check-speed.ts 59 621` (2 to 5 minutes a block without a GPU)
2. `node src/12-take-views.ts N`, into a folder of its own (`STREET_VIEW_VIEWS`), before and after a change. Compare them side by side.
3. `node src/13-walk.ts N`. It proves that clicks still find their building and that `F` and `B` still work.

## Pass checks

Each block's worst fixed view must stay under these. Both photo and drawn fronts are counted, each with its shadows drawn again, which is the dearest frame there is.

| Count                                    | Limit     | Block 59  | Block 621 |
| ---------------------------------------- | --------- | --------- | --------- |
| Draw calls in a frame                    | 1,000     | 676       | 844       |
| Triangles in a frame                     | 4,000,000 | 1,129,672 | 1,921,824 |
| MB loaded (pictures, sky and scene data) | 25        | 13.6      | 18.7      |
| Seconds to build the scene, not limited  |           | 5.4       | 6.3       |

Before this job a frame of block 59 took about 11,000 draw calls and 7 million triangles, and block 621 loaded 58 MB. The code and lettering add about 0.6 MB, which the check leaves out.

Judge by counts, never by frame times on a computer without a GPU. The seconds are from such a computer. They leave out reading the pictures and preparing the GPU, which took several seconds more there.

## How it is kept light

- **Joined by material.** `viewer/still.ts` joins everything of one material in each 48 m square of ground into one mesh. Squares out of view are not drawn. Each mesh keeps a list of which triangles belong to which building, and `buildingAt` looks a click up in it.
- **Fronts in sets.** `F` switches between two joined sets of the photographed fronts. The drawn set is built the first time it is asked for. Everything else is in a third set that never changes.
- **Shadows drawn seldom.** `viewer/stillShadow.ts` keeps two shadow maps around the walker: a sharp one of 54 m and a broad one of 210 m. They are drawn again when he has gone 6 m, after `F`, and on a new block. Turning the head costs nothing.
- **Shapes for shadows only.** They are joined over all materials and hold only faces turned away from the sun, since shadow maps are drawn from back faces. Small parts and bars are in the sharp map only.
- **Sizes.** `Pieces` marks each part `fine` (a thin bar), `small` or `broad`. Fine parts are not drawn beyond 95 m, where a bar is thinner than a pixel.
- **No faces that nobody sees.** Window frames, sills and reveals are built with `boxSides`, without the sides that lie in the wall. A wall that a neighbour hides is one plain rectangle.
- **Few materials.** All lettered signs are painted on shared sheets (`viewer/signs.ts`). Surfaces that wear one picture share it.
- **The picture.** At most 1.5 pixels to a screen point, and ambient shade at half size.
- **Files.** Relief and shine pictures are 1,024 pixels. The 20 MB sky is split into a small HDR file for its light and a JPG to look at.

## If a count is over

- Draw calls: look for a material made anew for each building. Make it once, or paint many pictures on one sheet.
- Triangles: count them by material first. Windows, fire escapes, fences and lamps are the usual causes, because there are so many. Use `boxSides` and `bar`, and fewer sides on round things.
- MB: list the files that the page asks for, with sizes. Photo fronts were 3.6 MB for block 59 and 9.3 MB for block 621.

New static things need nothing special: add them to a `Part` in `viewer/main.ts`. A mesh must have positions and normals, texture coordinates if its material has a picture, and colors if it uses vertex colors. Anything that moves must not go through `makeStill`.

## What was tried

- White dashes along sills and shop bases looked like cracks. They were the tops of narrow ledges mirroring the sky at a shallow angle, under a pixel high. `turnLedges` in `viewer/pieces.ts` lights them as if they faced forwards. Shadow bias and ambient shade made no difference.
- The shadow maps of three.js as they come. They follow the view, so they were drawn again in each of the three passes over the scene. That was a large part of the draw calls.
- Passes of their own for glass and road wear, which the ambient shade adds by itself. They are off (`transparencyAware: false`), and the pictures look the same.
- Joining alone. It cured the draw calls but left 5.3 million triangles in the worst view; the hidden faces and the sunny side of the shadow shapes had to go.

## Known mistakes

- Not counted since the ground got its slopes, which cut roads and sidewalks into more triangles and add a foundation to each building.
- Block 621 is near both limits. A denser block, or cars, will need far rows of simpler houses.
- Cars are not drawn yet and are not in these counts.
- Frame times have not been measured on a laptop. The limits are guesses. The owner's MacBook M1 runs both blocks smoothly, so on December 23, 2026 the limit for triangles was doubled to 4 million. Frame times on real computers should replace it.
- Photo walls are cheap: all of block 621's take about 12,000 triangles. The block's 1.7 million are nearly all in modelled detail: iron (fire escapes, fences) 0.41, stone 0.38, brick 0.37, paint 0.20, stucco 0.15. Distant walls carry as much detail as near ones, so that is the first place to save.
- A thin fire escape or fence disappears at 95 m in one step.
- Shadows end about 135 m from the walker on a usual screen; they ended at 170 m before.
- Step 10 used to save its downloads as `NAME-normal.jpg` and `NAME-rough.jpg`. In an older store, rename those to `NAME-normal-original.jpg` and `NAME-rough-original.jpg` first, or it downloads them again.

## Tokens

None at run time.
