# Models of buildings, and the code that shows and bakes them

The way of working is in [factory/README.md](../factory/README.md). This page says how a model is built up.

One agent looks at the photo and writes the shape of the building in code. The photo is then thrown back onto the shape from the place where the photographer stood, like a slide projector (`projector.ts`), so no texture has to be cut out by hand. Nobody describes the building in words first.

1. Make a folder `trial/<name>/` with `model.ts`; `trial/b621-46/model.ts` is a plain one. Units are metres. The left foot of the front is 0,0,0; x runs right along the front, y up, z towards the street. A corner building has its second front along its own direction.
2. `photos`: for each photo its id, `pairs` (four from the surveyor's corners; older models have 8 to 15: a point of the model and where the photo shows it, on a grid of 1000 across and 1500 down), a first guess of the photographer's place, and `masks`: outlines of cars, people and poles in front.
3. `build(kit)`: ordinary three.js. `kit.photo(0, { color })` is the wrapped photo with a fill for what it does not show, `kit.photo(0, { map: kit.drawn(...) })` fills with a drawn picture, `kit.plain('#777')` is plain.
4. `node trial/look.ts <name>` with `STREET_VIEW_STORE` and `STREET_VIEW_VIEWS` set. It prints how far each pair is off (aim: under 5) and writes three pictures: photo beside model beside both laid over each other; the street views; the street views with everything the photo did not supply in pink.

## First results, 24 December, before the factory

| House                       | Made by                             | Minutes | List price  | Notes                                                                               |
| --------------------------- | ----------------------------------- | ------- | ----------- | ----------------------------------------------------------------------------------- |
| 72 Perry (`perry-b`)        | Sonnet, from nothing                | 7       | $1.25       | shapes good; stoop and door plain grey, a seam                                      |
| 72 Perry (`perry-a`)        | Opus, from nothing                  | 9       | $2.52       | best; borrows seen pieces of the photo for unseen ones                              |
| 367 Bleecker (`bleecker`)   | Opus, from nothing                  | 16      | $3.12       | corner, three photos blended                                                        |
| 22-24 Division (`division`) | Opus, from nothing                  | 10      | $3.57       | marquee; price includes earlier study of the photos                                 |
| Perry lot 48 (`perry-48`)   | Sonnet, from the parts of `perry-a` | 5       | about $0.45 | $0.82 with the one-time split into `parts.ts`; pale slivers beside hoods and frames |

Faults of `projector.ts`: it lets the photo through about 0.3 m behind an edge, and it cannot combine photos. `parts.ts` and `bleecker/model.ts` each have a better one.
