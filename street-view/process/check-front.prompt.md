The picture has two parts side by side, with a red bar between them. Left: a photograph of a building wall from 1940, seen at an angle. Right: a straight-on picture of the same wall, made by an image model, which was told to remove everything that stands or sticks out before the wall. The white border of the right picture, if any, does not count.

The right picture is not meant to be a true copy. It has to be a believable clean front that contradicts nothing in the left picture. Say what you see; do not judge.

Answer with JSON only:

{
  "columnsSource": the number of window columns of this one building in the left picture. Follow the sills and lintels of the upper floors into the distance, up to where the next building begins, and count. Columns seen only as slivers count. null if you cannot tell,
  "columns": window columns across the upper floors in the right picture,
  "storeys": storeys in the right picture, the ground floor included,
  "words": every word or number you can read in the right picture, spelled exactly as drawn, garbled ones too. Leave out marks in which no letter can be made out,
  "large": each thing of these kinds in the right picture that is more than a trifle, about half a window or bigger: a sign that sticks out from the wall, a person, a vehicle, a pole, the elevated railway, a fire escape or balcony. A sign flat on the wall is not one. [] if none,
  "small": everything else left standing before the wall in the right picture, such as thin wires, boards standing on the sidewalk, railings, buckets, hydrants, lamps, awning bars, and any of the kinds above that are smaller than that. [] if none,
  "straightOn": false if the right picture is still seen at an angle,
  "madeUp": short notes on things in the right picture that the left one contradicts or does not show
}
