Now the second question about the same photo. List everything that is not flat wall, in two lists, and then what these questions do not cover.

"attached": things that belong to a building and stick out from its wall or stand on its roof.
- "type": "hanging sign", "flat sign", "marquee", "awning", "canopy", "fire escape", "bay window", "balcony", "cornice", "stoop", "porch", "railing", "wall lamp", "roof sign", "sign frame", "water tank", "chimney", "stair head", "flag" or "other"
- "flat sign" is a board that stands more than a hand's width before the wall. Leave out boards and letters flat on it
- "cornice" only if it reaches out so far that its underside shows
- "canopy" is a cloth or metal roof from a door to the curb, "roof sign" a billboard with a picture or words, "sign frame" an empty or lit frame
- "wall": the id of its wall from your first answer, or null if that wall is not listed
- "outline": 4 to 24 points, clockwise, following its true silhouette
- "out": how far it reaches out from the wall in metres, estimated from doors (2.1 m) and people; for things on a roof, their height above the roof
- "facing": "street" if its face is parallel to the wall, "along" if it hangs at a right angle to the wall so that people walking by can read it, or null
- "text": its words, or null. Put "…" where letters are covered or cut off

"free": things that stand apart from every building. List only what you can recognize by itself. A dark shape, a blur or a sliver at the edge that you would have to guess at is left out: an empty place is better than a wrong thing. An empty list is a good answer.
- "type": what it is, one of "car", "taxi", "truck", "bus", "horse cart", "pushcart", "baby carriage", "tree", "lamp", "traffic light", "traffic post", "street sign", "hydrant", "gas pump", "ash can", "newsstand", "goods", "railing", "person", "elevated", "board" (the lot board with its stand and who holds it) or "other". A station wagon is a car. A cart is a "horse cart" only if you see its horse or the shafts for one, else a "pushcart". A lamp post with street names on it is a "lamp"; an advertising board on the sidewalk is "other"
- "what": a few plain words that would help to build it
- "outline": 6 to 24 points, clockwise, following its true silhouette closely, the whole thing and not a box around it. A car's roof, windscreen, hood and fender each need points. A thin pole gets a narrow outline. Look along all four edges of the picture for things that are cut off there. Bare trees are easy to miss: look for thin branches against the sky and trunks at the curb, and outline trunk and crown together; say in "what" if it is bare or in leaf, and if an iron guard stands around it
- "hides": ids of the walls it covers in part, or []

"unusual": what someone rebuilding this street in 3D would get wrong with only your answers so far, because no field has room for it: a building that is no plain box with walls, such as a church, a theater front, a gas station, a domed or round building; a structure over or under the street; an object that few streets have; a building so well known that people would look for it. At most 3, most important first. An ordinary street gives []. Tenements, fire escapes, stoops, shops, cars, billboards and the lot board are ordinary.
- "what": what it is, up to 8 words
- "why": what the answers so far miss about it, up to 20 words
- "outline": as above
- "landmark": its name if you are certain of it from lettering or shape, else null

Answer with one JSON object and nothing else:
{"attached":[{"type","wall","outline","out","facing","text"}],"free":[{"type","what","outline","hides"}],"unusual":[{"what","why","outline","landmark"}]}
