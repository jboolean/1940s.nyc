# Job: test a block

Says whether a block is good enough to show, and lists what to fix, worst first. The tester built none of it and fixes nothing.

Run by an agent that can look at pictures. No model call from code.

## Inputs, outputs and commands

|     |                                                                           |
| --- | ------------------------------------------------------------------------- |
| In  | `data/block-N/scene.json`, and the photos and baked houses in the store   |
| Out | a report: scores, the walk test, and a list of faults, each with an owner |

    export STREET_VIEW_STORE=/path/to/store
    export STREET_VIEW_VIEWS=/path/to/pictures
    node src/check-scene.ts 621
    node src/12-take-views.ts 621        # every fixed view
    node src/13-walk.ts 621            # leave the block out for both pilots
    node src/check-speed.ts 621        # draw calls, triangles, megabytes

Without a GPU, a view takes about 5 s and the walk test and the speed check 2 to 2.5 minutes each a block. Run one of these at a time.

## 1. Judge the pictures

Look at every picture at full size: a contact sheet hides smears, gaps and floating parts. Judge as someone who has never seen the project. Give each view three marks from 1 to 5; its score is their mean.

| Mark | Photograph, not game                     | January 1940, New York        | Free of visible faults        |
| ---- | ---------------------------------------- | ----------------------------- | ----------------------------- |
| 5    | could be a street photo at first glance  | nothing to question           | none found                    |
| 4    | a photo except for small parts           | one small doubt               | only found by searching       |
| 3    | plainly made by computer, but believable | something expected is missing | one or two seen at once       |
| 2    | looks like a game                        | wrong place or period         | a large one in the foreground |
| 1    | toy or empty scene                       | impossible in 1940            | broken                        |

If the owner has left something out on purpose, such as vehicles, give a second score that leaves only that aside. The pass line counts the score as it stands.

The fixed views stand in the middle of the road and hide what a visitor meets on the sidewalk. Take about 3 more views a block, 2.5 to 3.5 m from a front and along it: open `openViewer` of `src/browser.ts` with `block=621&eye=x,1.65,z&toward=x,2.4,z&fov=62&color=on`. A point before a front is `left + (right - left) * t + normal * metres`, from `fronts` in `scene.json`. Report these apart from the average.

## 2. Judge the likeness

Only modelled buildings have a likeness. Put each beside its photo (`photos/full/` in the store) from about where the photographer stood, and score it:

| Score | Meaning                                                                 |
| ----- | ----------------------------------------------------------------------- |
| 5     | same building at once: storeys, windows, signs, cornice, door and stoop |
| 4     | same building, with one part wrong                                      |
| 3     | right size and kind, several parts wrong                                |
| 2     | another building of the same size                                       |
| 1     | wrong building                                                          |

## 3. Test the interaction

`src/13-walk.ts` checks loading, the panel, free walking against walls, dragging, stepping by key and by click, the M, F and B keys and buttons, the memory of B, the block buttons, and the console. It exits with 1 if a check fails. `skip` means that a photo is not in this store, which is no fault of the viewer.

## Pass line

- The views score 4 or more on average, and none is under 3.
- The modelled lots score 4 or more on average.
- There is no blocker.
- The walk test passes.

A **blocker** is something a visitor would notice within seconds and take for broken, or that no street of 1940 had. **Should fix** is seen when looking around. **Minor** is only found by searching.

Merge repeats into one entry with the likely common cause, at most 15 in all. For each, give the view, where in the picture, and which job sheet owns it.

## Faults to look for

- A plain block where `houses.json` names a model.
- A plain wall standing within a model, such as behind its glass.
- A hanging sign flat on the wall; a stepped or curved top made straight.
- Paving that differs from the photos of that street.
- Signs with half a word, or misspelled words.
- A photo stretched or blurred over a model.
- Slits of light between houses and thin lines of sun on the road.
- Things of the sidewalk that stand in the road, most often where streets cross.
- Empty roads; a wide road with nothing on it; the wrong thing across the end of a street.
- White manhole covers, round pale spots on the road.
- Anything newer than January 1940.

## What was tried

- Contact sheets alone: too small. The worst faults of the first round were found at full size.
- Walking with drawing on: 7 minutes a block without a GPU, over a second for each frame. The test now switches drawing off between the checks that need a picture.
- Clicking fixed spots on the ground failed when no place to stand was in view. The test now looks for one and turns until it finds it.

## Known mistakes

- The walk test runs into walls from one place in each block. It does not prove every wall.
- Scores are one agent's opinion. Compare rounds judged with the same sheet, and do not read much into differences under half a point.
