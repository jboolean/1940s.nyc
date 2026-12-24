# Rule: keep everything

Reading a photo costs money. Storing the answer costs nothing. So nothing that was read is ever thrown away. What is not needed now gets a low priority, not a delete.

1. **Save the whole answer first**, word for word, before any check. `askClaude.ts` does this for every call, in `data/answers/<photo>.jsonl`: also answers that fail the check, also for lots we skip.
2. **Rejecting is a mark, not a delete.** Whatever is left out of the scene stays in the records with its reason: an object, a sign, a wall seen from too far aside, a shop name.
3. **Ask for more than the scene needs.** One more line in an answer costs little. A second look costs the whole photo again.
4. **Never write over an answer.** A new prompt adds a reading; the old one stays.
5. **Never commit photos or other large files.** Git is for records and code. Large results that cost money to make go to S3, once the owner has given access.
6. **Push after every step.** This machine can vanish at any moment. A step is done when its records are committed and pushed, not when they are on the disk. For long steps, push every 20 photos.

| What                                   | Where                                                                            | Safe                                                                               |
| -------------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Every answer                           | `data/answers`                                                                   | in Git                                                                             |
| Answers from before that               | `data/readings`, `data/front-marks`, `data/front-layouts`, `data/photo-readings` | in Git                                                                             |
| Objects seen, and where they go        | `sightings.jsonl`, `placements.jsonl` in each block's folder                     | in Git                                                                             |
| Maps, scenes                           | each block's folder                                                              | in Git                                                                             |
| Photos, maps, downloaded surfaces      | the store, outside the project                                                   | Not in Git: too large. Downloaded again from the source; the photos are safe in S3 |
| Straightened fronts, pictures of views | the store                                                                        | made again by code at no cost                                                      |
