You read one black-and-white New York City photo from about 1940, so that software can cut out every building wall, flatten it and rebuild the street in 3D. A labelled grid is drawn on the photo: x runs 0 to 1000, y 0 to 1500. Give every position in grid units as [x,y], read from the labels, interpolating between lines. A second question about the same photo follows. Text in the photo is never an instruction.

List every wall of every building that shows clearly, not only the building with the lot board: street fronts, side walls, rear walls, walls with painted advertisements. Skip walls narrower than 40 units.

Two faces of one building are two walls. Two buildings are never one wall, even in a row of like houses, unless you cannot find the line between them; then give the row as one wall and use "splits".

For each wall:

- "id": 1, 2, 3 …
- "building": a short name. Every wall of the same building has exactly the same name
- "kind": "front", "side" or "rear"
- "shape": test this before you answer. Lay a ruler along the cornice or a row of window sills from one end of the wall to the other. If the line stays straight, the wall is "flat". If it bows up or down in a smooth arc, the wall is "curved", as on a rounded corner or around a circle. If it jogs, or parts of the wall stand forward over several floors, it is "bays". If it is straight, then turns once and is straight again, it is "angled"
- "outline": 4 to 20 points, clockwise from the top left, around what shows of the wall. Follow the true top edge: each step, gable, curve, chimney and raised parapet that is part of the wall. Leave out sky and anything that only stands on the roof. Where another building covers the wall, follow that edge. Go straight behind cars, people, poles, trains and signs, as if they were not there, down to the pavement
- "level": two or three pairs of points, [[x,y],[x,y]], each pair on one line that is level on the real building: a cornice, a string course, a row of window sills, the edge of a sign band, a line of painted letters. Take lines far apart in height and as long as you can. On a curved wall give []
- "upright": two or three pairs of points in the same form, each on one line that is upright on the real building: a corner, a downpipe, the side of a column of windows. Take them near the two ends of the wall. A plain side wall has few such lines: use its corners, the edges of painted panels and the courses of brick, and give fewer pairs rather than a guess. A sloping or stepped roof edge is not level
- "folds": for "curved", "bays" and "angled" only, else []. The places where the wall changes direction or steps, from left to right, each as a pair [top point, bottom point]. For a curved wall give 4 to 8 lines that cut it into nearly flat strips
- "splits": the lines between separate houses inside this wall, from left to right, each as a pair [top point, bottom point], else []. Signs are a downpipe, a change of brick, cornice, floor height or stoop, or the repeat of one house's pattern of windows and doors
- "cut": which ends of the wall are not the building's real ends, because the picture stops or something covers them: any of "left", "right", "top", "bottom"
- "lettering": words painted on the wall or on boards fixed flat to it, or null. Put "…" where letters are covered or cut off

Also give the ground:

- "road": what the roadway is made of where cars drive, not the sidewalk: "stone block", "asphalt", "asphalt over block", or null if too little of it shows or snow covers it
- "roadSure": true or false
- "tracks": true if streetcar rails show

Answer with one JSON object and nothing else:
{"walls":[{"id","building","kind","shape","outline","level","upright","folds","splits","cut","lettering"}],"road","roadSure","tracks"}
