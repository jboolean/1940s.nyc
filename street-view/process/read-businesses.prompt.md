Now the last question about the same photo. The pictures with this message are close-ups of its lower walls at full size, from left to right, with the same grid numbers along their edges. Read small lettering from them. Record all lettering in the photo, in two lists.

"businesses": every business, school, club, theater, church or office that shows by its lettering, on any wall, window, awning or sign, near or far. This goes into a directory of 1940, so never make one up.

One entry for each business, not for each sign. Join the signs of one shop. An entry you are not sure of is welcome if "sure" says so.

For each:
- "name": the name of the firm as lettered, or null if the signs only say what is sold
- "lettering": the words you read, in their own spelling, signs parted by " / ". Put "?" for each letter you cannot make out and "…" where a sign is cut off or covered. Do not finish a word here from what you expect it to say
- "full": the same words with hidden or cut-off letters filled in, but only where one word alone can fit, as DELICATESSEN for "DELICAT…" or RADIO for "RAD…", or where another sign of the same shop shows the rest. Never complete the name of a person or firm by guessing. Leave out any word that stays incomplete
- "trade": what kind of business it is, as exactly as the signs and windows show, in up to 8 plain words: "Polish soup restaurant", not "restaurant"; "ladies' gloves and hosiery shop", not "clothing". Do not add what does not show. If only the general kind is clear, give that
- "details": goods, prices, telephone numbers, owners, languages, opening hours, how the shop looks: whatever its signs and windows tell, or null
- "wall": the id of its wall from your first answer, or null
- "number": a house number lettered on it or on its door, or null
- "at": [x,y], the middle of its clearest sign
- "sure": "high" if you can read the name letter by letter, "medium" if one or two letters are doubtful, else "low". Judge the name only; if there is none, judge the trade

"lettering": every other piece of writing or picture sign, whatever it stands on: advertised brands and products, billboards and the firm that owns them, posters, notices, "for rent" and "to let", lettering and number plates on cars and trucks, street signs, house numbers, dates and names carved on buildings, newspapers, chalk, painted remains of old signs.
- "text": the words as you read them, with "?" and "…" as above; for a picture sign what it shows
- "on": what it stands on, and what it is for, in plain words
- "at": [x,y], its middle
- "sure": "high", "medium" or "low"

Answer with one JSON object and nothing else:
{"businesses":[{"name","lettering","full","trade","details","wall","number","at","sure"}],"lettering":[{"text","on","at","sure"}]}
