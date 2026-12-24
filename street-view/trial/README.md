# Trial: a building modelled straight from its photo

One agent looks at the photo and writes the shape of the building in code. The photo is then thrown back onto the shape from the place where the photographer stood, like a slide projector (`projector.ts`), so no texture has to be cut out by hand. Nobody describes the building in words first.

1. Make a folder `trial/<name>/` with `model.ts`; `trial/example/model.ts` is the smallest one. Units are metres. The left foot of the front is 0,0,0; x runs right along the front, y up, z towards the street. A corner building has its second front along its own direction.
2. `photos`: for each photo its id, 8 to 15 `pairs` (a point of the model and where the photo shows it, on a grid of 1000 across and 1500 down), a first guess of the photographer's place, and `masks`: outlines of cars, people and poles in front.
3. `build(kit)`: ordinary three.js. `kit.photo(0, { color })` is the wrapped photo with a fill for what it does not show, `kit.photo(0, { map: kit.drawn(...) })` fills with a drawn picture, `kit.plain('#777')` is plain.
4. `node trial/look.ts <name>` with `STREET_VIEW_STORE` and `STREET_VIEW_VIEWS` set. It prints how far each pair is off (aim: under 5) and writes three pictures: photo beside model beside both laid over each other; the street views; the street views with everything the photo did not supply in pink.

## Parts and the shared wrap

`trial/parts.ts` has the parts of a row house (window, sill, door, stoop, `balustrade` and `fence` for the yard) and `house(kit, h, photos)`, which wraps all photos round what `maker()` gathered. A model then holds only its shape, pairs, masks and hints; `perry-48` is the smallest example. The wrap (`wrap.ts`, `heal.ts`, `rays.ts`) works by itself:

- Each place takes the photo that sees it best, then the next; tones are matched and bent so that no joint shows.
- A ray to the photographer decides what is hidden. Close to edges the photo is not trusted.
- What no photo sees comes from the other half of the part (`twin`), from a part of the same shape, or from the same wall near by. Party walls and basements get the house's own wall texture.

Hints of a part (`Look`): `twin`, `borrow`, `hidden` (the photos show something else there), `until` (so they do right of this x), `sky` (what is brighter is not the part), `tint` (a grey for what is never seen). Building takes 20 to 60 seconds.
