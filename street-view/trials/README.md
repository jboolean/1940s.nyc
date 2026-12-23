# Trials

Rough scripts from experiments, kept so that nobody has to work them out again. They hold fixed paths and are not part of the factory. The answers they got are in `data/photo-readings`.

- `read-walls.ts`: asks the three questions of [read-walls.md](../process/read-walls.md) in one conversation for each photo, close-ups included
- `flatten-walls.py`: turns those answers into flat walls, with the right-angle repair for side walls
- `coloured-light.patch`: gives the light on photo walls a colour; see [light-and-colour.md](../process/light-and-colour.md)
- `depth-model.py`, `segmentation.py`: looked for things in front of buildings; both did worse than asking
- `sign-letters/`: how the lettering of the street signs was made; see [street-signs.md](../process/street-signs.md)
