# Job: test a block

Says whether a block is good enough to show, and lists what to fix, worst first. The tester built none of it and fixes nothing.

Run by an agent that can look at pictures. No model call from code.

## Inputs, outputs and commands

| | |
| --- | --- |
| In | `data/block-N/scene.json`, and the photos and fronts in the store |
| Out | a report: scores, the walk test, and a list of faults, each with an owner |

    export STREET_VIEW_STORE=/path/to/store
    export STREET_VIEW_VIEWS=/path/to/pictures
    node src/check-scene.ts 621
    node src/12-take-views.ts 621        # every fixed view
    node src/11-compare.ts 621 33 46 73  # about 5 lots a block
    node src/13-walk.ts 621            # leave the block out for both pilots

Without a GPU, a view takes about 5 s and the walk test 2 to 2.5 minutes a block. Run one of these at a time.

## 1. Judge the pictures

Look at every picture at full size: a contact sheet hides smears, gaps and floating parts. Judge as someone who has never seen the project. Give each view three marks from 1 to 5; its score is their mean.

| Mark | Photograph, not game | January 1940, New York | Free of visible faults |
| --- | --- | --- | --- |
| 5 | could be a street photo at first glance | nothing to question | none found |
| 4 | a photo except for small parts | one small doubt | only found by searching |
| 3 | plainly made by computer, but believable | something expected is missing | one or two seen at once |
| 2 | looks like a game | wrong place or period | a large one in the foreground |
| 1 | toy or empty scene | impossible in 1940 | broken |

## 2. Judge the likeness

`11-compare.ts` puts the photo on the left, the drawn front in the middle and the photo front on the right. Take lots from every street, corners and drawn fronts included. Score the right-hand picture:

| Score | Meaning |
| --- | --- |
| 5 | same building at once: storeys, windows, signs, cornice, door and stoop |
| 4 | same building, with one part wrong |
| 3 | right size and kind, several parts wrong |
| 2 | another building of the same size |
| 1 | wrong building |

The tool passes over a lot with no photo front. Judge such a lot from a fixed view that shows it, beside its photo in the store.

## 3. Test the interaction

`src/13-walk.ts` checks loading, the panel, free walking against walls, dragging, stepping by key and by click, the M, F and B keys and buttons, the memory of B, the block buttons, and the console. It exits with 1 if a check fails. `skip` means that a photo is not in this store, which is no fault of the viewer.

## Pass line

- The views score 4 or more on average, and none is under 3.
- The compared lots score 4 or more on average.
- There is no blocker.
- The walk test passes.

A **blocker** is something a visitor would notice within seconds and take for broken, or that no street of 1940 had. **Should fix** is seen when looking around. **Minor** is only found by searching.

Merge repeats into one entry with the likely common cause, at most 15 in all. For each, give the view, where in the picture, and which job sheet owns it.

## Faults to look for

- A photo stretched or blurred over a front, most often on the walls nearest the camera at a street's corner.
- Cars, people, steps and pavement still flat in a photo front; blank or smeared patches where they were taken out.
- A stoop both flat and solid; stairs that lead to no door; a house with no door.
- Fronts that stand free of their building: black boxes behind windows, fins above the roof, slits of light between houses and thin lines of sun on the road.
- Drawn shops that repeat: the same dark glass, blinds and blank sign along a whole street.
- One row of like houses in several colours.
- Unlike neighbours: a photo front beside a clean drawn one.
- Empty roads; a wide road with nothing on it; the wrong thing across the end of a street.
- White manhole covers, round pale spots on the road, very bright window bars.
- Anything newer than January 1940.

## What was tried

- Contact sheets alone: too small. The worst faults of the first round were found at full size.
- Walking with drawing on: 7 minutes a block without a GPU, over a second for each frame. The test now switches drawing off between the checks that need a picture.
- Clicking fixed spots on the ground failed when no place to stand was in view. The test now looks for one and turns until it finds it.

## Known mistakes

- In `11-compare.ts` the first photo front of a run may come out black, because it is pictured before it has loaded. Judge that lot again as the second of a run opened with `fronts=photo`.
- A compare picture that is wholly black means that the camera found for that photo stands inside a building. That is a fault of the block.
- The walk test runs into walls from one place in each block. It does not prove every wall.
- Scores are one agent's opinion. Compare rounds judged with the same sheet, and do not read much into differences under half a point.
