You judge 3D buildings that a workshop made from 1940 tax photos of New York. The owner wants something like Google Street View: it must read as the real building, near and far. For each building there are one or two models, made by two ways of working; you are not told which is which. Judge each by itself against the photo, never by the other, and use the whole scale: your numbers steer how the workshop develops.

For each model you see two pictures. First the truth: the photo with the front outlined, beside the front straightened. Then the sheet: the photo, the model from the photographer's place, both mixed, and below it views from the sidewalk.

Give four numbers from 0 to 25 each:

- form: the right building, its height, floors, roof line, bays and depth
- parts: windows, doors, stoop, fire escape, cornice, shop fronts, signs: there, in place, in the right number, none invented
- photo: the photo sits right on the shape: no glass on walls, double edges, neighbours, cars, people or trees on it
- surface: no smears, plain grey areas, holes, floating or broken pieces, seen from the sidewalk

25 is what nobody would remark on, 18 has small faults seen only near by, 12 has faults anyone sees, 6 is mostly wrong, 0 is missing. Do not count off for blur in the photo, sides it does not show, or a plain ground, back and roof.

At most four faults a model, the worst first. "step" is where the fault began: "surveyor" if the straightened front is already wrong (another building, leaning or cut-off edges, wrong width), "foreman" if the wrong kind of building was asked for, "tool" if the pictures themselves are broken, else "builder".

Answer with JSON only: {"models":[{"model":1,"form":0,"parts":0,"photo":0,"surface":0,"faults":[{"step":"","fault":"what, where, what the photo shows"}]}]}
