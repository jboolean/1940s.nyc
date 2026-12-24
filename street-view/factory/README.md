# The factory

A set of agents, each with one job and a short life. Programs are their tools. Every agent that judges a building has the photo itself before it, never a description of it.

| Role                            | Job                                                                                        | Hands over                   |
| ------------------------------- | ------------------------------------------------------------------------------------------ | ---------------------------- |
| [Foreman](roles/foreman.md)     | looks at the photos of a row and at the library; picks photo, example and hard cases       | a work list                  |
| [Builder](roles/builder.md)     | makes one house from its photo, by adjusting an example or from scratch; looks and repairs | `trial/<house>/model.ts`     |
| [Inspector](roles/inspector.md) | did not build it; compares photo and model                                                 | pass, or at most five faults |
| [Librarian](roles/librarian.md) | wakes when houses have passed; decides which are worth keeping as examples                 | `library.json`               |
| [Teacher](roles/teacher.md)     | once a block: turns the inspectors' faults into better instructions                        | changed role files           |

`node factory/hire.ts <role> <job> --cap <dollars>` starts one agent. A job is a file `$STREET_VIEW_STORE/factory/jobs/<job>.json` with the task and its pictures. The cap is hard, and every agent's cost goes to `factory/ledger.jsonl` in the store; `FACTORY_BUDGET` is the hard limit for all agents of a batch together.

`library.json` lists canonical buildings and pieces: where they stand, what they are, which file holds their shape. Their pictures are in the store (`library/<name>.jpg`), because they are made from photos. Only shapes are reused; every house wears its own photo.
