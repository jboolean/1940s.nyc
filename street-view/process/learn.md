# Job: learn from each block

Makes the factory better with every block, instead of better fitted to the blocks it has seen. It runs once at the end of each block, and at once if the same fault turns up three times.

**A block is not finished until this job is done.** Nothing in `src/` runs it yet; an agent does it by this sheet.

Files:

| File                                   | Holds                                                                           |
| -------------------------------------- | ------------------------------------------------------------------------------- |
| [lessons.md](lessons.md)               | every lesson, one row each, open ones first                                     |
| [objects-wanted.md](objects-wanted.md) | how street objects are recorded and placed, and how to see what is wanted       |
| `data/hard-photos.json`                | the test set: photos that broke something once, and what a good answer must say |

## 1. Notice

Collect from five places. None of them needs someone who knows the block.

| Source          | What it shows                                                                                                               |
| --------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `unusual`       | the reader's own list of what our questions have no room for: a dome, a church, a statue, a landmark                        |
| Type `other`    | things without a name in our lists                                                                                          |
| Rejects by code | walls that lean or do not fit the map, sightings that found no place, photos not read by the current prompt, broken answers |
| The tester      | faults in the views, from [test-block.md](test-block.md)                                                                    |
| The owner       | every remark, word for word                                                                                                 |

Things that go missing without a word are the worst. Each step must write down what it left out and why ([keep-everything.md](keep-everything.md)). Eight tree sightings on Perry Street became three trees, and no one was told. For objects, look at what is `waiting`.

## 2. Find the cause

Follow the fault back to the first step that got it wrong: photo, reading, flattening, map, building, drawing. Look at that step's saved answer beside the photo. Write down the cause, not the symptom.

## 3. Choose the smallest cure that helps other blocks

| The fault is                                                     | Cure                                                                                             |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| a fact about one lot                                             | an entry in `corrections.json`. No rule                                                          |
| something new that will come again, such as an object or a shape | a type in `data/object-types.json` or in the table of shapes in [read-walls.md](read-walls.md)   |
| something the reader misses or misreads                          | the prompt                                                                                       |
| something the reader had right and we lost                       | the code. Never the prompt                                                                       |
| a landmark or a structure like no other                          | made by hand once, as a model of its own, from all photos of it. Ask the owner if it costs money |

Seen once, it is an entry. Seen on two blocks or three photos, it becomes a rule. A rule names no lot and no street.

## 4. Prove it

1. Add the photo that failed to `data/hard-photos.json`, with what a good answer must say. Write that down **before** changing anything.
2. Change one thing.
3. Run the test set, old and new photos.
4. Keep the change only if the new photo passes and no old one gets worse. Run a photo twice if the result is close, since two readings differ a little.
5. Then read 5 photos that no one has looked at, from another neighborhood. This is the check against learning the test set by heart.
6. If it fails twice, put it in `lessons.md` as open, with what was tried, and go on. Do not add a third loop.

Keep the test set under 40 photos. When it is full, take out one that shows the same as another. Try to remove a line from a prompt for each one added: a long prompt costs money on every photo in the city.

## 5. Go back

Write in `lessons.md` which finished blocks have the same fault. Fixes in code: build those blocks again. Fixes in a prompt: read again only the photos that show the fault. Do not read a finished block again for a small gain.

## Who does it

One agent on the strongest model, apart from the ones that build. It gets the logs, the sheets and the failing photos only. Limit: one tenth of the tokens the block cost. It may change prompts, lists and sheets by itself once step 4 passes. It asks the owner before anything that costs money, changes the look of everything, or makes every photo dearer by more than a tenth.

## Is it learning?

Write one line for each block at the foot of `lessons.md`. From block to block the numbers should fall, most of all on new kinds of neighborhoods:

- faces without a photo though a photo shows them, as a share of all faces
- walls rejected by code
- `other` and `unusual` entries that no list knew
- faults found by the tester, and by the owner
- cost for each building

If a number rises on a new kind of neighborhood, that is expected once. If it stays up, stop and find out why before starting more blocks.

To learn fast, do not go through the city in order. Take blocks as unlike each other as possible first: a row house street, Midtown towers, the waterfront, a park edge, a block with a church or a theater, a factory district, a block of vacant lots.
