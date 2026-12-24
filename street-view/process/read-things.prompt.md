Now the second question about the same photo. This is a survey of New York as it stood: record everything that is in the photo, not only what a model of the street would need. It is read once, and people will later ask things of it that nobody has thought of yet. So put down what is there in your own words, however ordinary or strange. There is no list of kinds to choose from, and nothing is too small or too odd to mention. What you cannot make out you still record, marked as not sure, by the shape you see. Never name a thing you did not see.

"attached": everything that belongs to a building but is not flat wall: whatever sticks out from it, hangs on it, stands on its roof or in its windows and doorways. Also awnings, lamps, ladders, laundry, flower pots, window displays, blinds, antennas, repairs, damage.
- "what": what it is and what it looks like, in plain words
- "wall": the id of its wall from your first answer, or null if that wall is not listed
- "outline": 4 to 24 points, clockwise, following its true silhouette
- "out": how far it reaches out from the wall in metres, estimated from doors (2.1 m) and people; for things on a roof, their height above the roof; 0 if flat
- "facing": "street" if its face is parallel to the wall, "along" if it hangs at a right angle to the wall so that people walking by can read it, or null
- "text": its words, or null. Put "…" where letters are covered or cut off
- "sure": true or false

"free": everything that stands apart from the buildings, on the street, the sidewalk, in yards, over the street or in the sky: vehicles, people, animals, plants, poles, wires, goods, litter, snow, anything. For a vehicle add body, make and year as far as they show; for people what they wear and do; for a tree if it is bare or in leaf and if it has a guard.
- "what": what it is and what it looks like, in plain words
- "outline": 6 to 24 points, clockwise, following its true silhouette closely, the whole thing and not a box around it. A thin pole gets a narrow outline. Look along all four edges of the picture for things that are cut off there, and against the sky for thin branches and wires
- "hides": ids of the walls it covers in part, or []
- "touches": for what stands on the ground, 1 to 4 points where it meets it: each wheel that shows, the foot of a pole, the legs of a cart. Else []
- "heading": for a vehicle, a cart or whoever walks, which way it points, in plain words: "along the street, front to the left", "nose to the curb", "backed up to the door". Else null
- "stands_on": "road", "sidewalk", "yard", "park", "open lot" or your own words
- "sure": true or false

"ground": every kind of ground that shows, from the camera's feet to the walls: roadway, gutter, curb, sidewalk, yard, park, open lot, loading place, and patches in them such as dirt, grass, mud, snow, puddles, rails, manholes, painted lines.
- "what": what it is made of and how worn, in plain words: "granite blocks, sunk along the rails", "bare trodden dirt with thin grass"
- "part": what it is part of, in plain words, such as "roadway" or "park"
- "outline": 4 to 24 points round what shows of it
- "edge": what bounds it toward the next kind of ground, such as "stone curb about 15 cm high", or null
- "sure": true or false

"unusual": whatever someone who knows only ordinary New York streets would not expect here, most important first: a building or structure of an uncommon form, an object few streets have, an event, a well-known place.
- "what", "why" (what makes it unusual), "outline", and "landmark": its name if you are certain of it from lettering or shape, else null

"notes": a list of sentences on everything else the photo tells: what the street is used for, how well each building is kept, what is being built or torn down, what shops show and what things cost, season, weather, light and time of day, marks or damage on the photo itself, and anything that did not fit above.

Answer with one JSON object and nothing else:
{"attached":[{"what","wall","outline","out","facing","text","sure"}],"free":[{"what","outline","hides","touches","heading","stands_on","sure"}],"ground":[{"what","part","outline","edge","sure"}],"unusual":[{"what","why","outline","landmark"}],"notes":[""]}
