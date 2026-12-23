# Job: read one tax photo

Describes the building on one lot so that code can draw it.

Run by `src/6-read-photos.ts`. The prompt is [read-photo.prompt.md](read-photo.prompt.md), followed by the JSON schema of `Reading` in `src/schema.ts`.

## Input

One photo, 720 pixels wide, and three lines of text from the maps: the address with its floors and width, and the neighbour on each side with its floors. Where a lot has several photos, the one without a letter at the end of its identifier is read. The lettered ones are often rejected negatives with a hole punched in them.

The model gets no tools, project files or settings.

## Output

One `Reading`: which part of the photo is the building, the building's features, and facts about the photo such as snow. Each feature has a confidence. Something that cannot be seen is null, with confidence `not-visible`.

## Pass checks

The answer must fit the schema. If not, it is asked for once more.

Step 7 then compares the reading with the maps and writes `warnings` on the record:

- the floors differ from the map
- the feet per floor or feet per window column are unlikely
- the model was unsure which building it was
- the floors, columns, ground floor or cornice were not visible

A warning asks for a second look at that field. It does not make the record wrong: a garage or a warehouse can have wide window columns.

## Reference photos

`data/truth.json` has the right answers for 20 photos. They were labelled by Opus 5.6 from the full-size photos before any model ran, and no person has checked them. Compare a setting with:

    node src/evaluate-readers.ts --model sonnet --size 720 --effort low

## Results on the 20 photos

Percentage right. All runs used low effort.

| Field            | Haiku 720 | Sonnet 720 | Opus 720 | Sonnet full size | Sonnet 720, prompt 2 |
| ---------------- | --------- | ---------- | -------- | ---------------- | -------------------- |
| right building   | 60        | 90         | 90       | 90               | 95                   |
| floors           | 30        | 70         | 65       | 80               | 100                  |
| window columns   | 21        | 58         | 63       | 63               | 53                   |
| stoop            | 60        | 95         | 100      | 90               | 95                   |
| fire escape      | 50        | 95         | 95       | 100              | 90                   |
| ground floor use | 50        | 90         | 90       | 95               | 95                   |
| cornice          | 50        | 90         | 95       | 90               | 95                   |
| roofline         | 60        | 90         | 90       | 95               | 95                   |
| wall material    | 68        | 95         | 95       | 95               | 100                  |
| raised basement  | 63        | 100        | 100      | 95               | 89                   |
| sign words       | 50        | 88         | 92       | 88               | 88                   |

Window columns on a side street were scored on only two photos: one right out of two for every setting except Haiku, which got none.

The first four columns used prompt 1. Prompt 2 added the building's own floors and width from the maps. Its score is on the same 20 photos that showed what to change, so expect a little less on new ones. The floors score also has help: the prompt states the floors on the map. Opus at full size was not run.

Haiku's score is partly the fault of a stricter format rule then in force, which also cost Opus some answers. The rule has since been relaxed, and Haiku has not been run again. Haiku was also wrong on most floors and window columns where its format was valid.

## Model

Sonnet 5.5 at 720 pixels, low effort. Opus and full-size photos cost more and were no better overall.

Tokens per building in the full run of 73 photos: 6,800 in all, made up of 2,200 new input, 3,400 cached input and 1,100 output. About 3,400 of the input is the fixed prompt and schema, which is cached when calls follow each other within a few minutes. All 73 answers were valid on the first try.

## Known mistakes

- Window columns are right only about half the time, at any setting. Do not trust `bays`. A measured front ([measure-front.md](measure-front.md)) has the right count; without one, code replaces an unlikely count with one from the width of the front.
- In a row of matching houses, the model may describe the house next door. The board on its stand can be off by a house.
- On a corner, the two street fronts get mixed up.
- Shaped parapets are often called flat.
