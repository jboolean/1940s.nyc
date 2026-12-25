# What the owner decided

## First of all: the process is the product

The blocks are test pieces. They get thrown out and built again as often as needed, until there is a process that works for the rest of Manhattan. So:

- Never mend a building or a block. A fault is a question about the process: which instruction, tool or handover let it through? Change that, then prove it on a block nobody has touched.
- Judge a change by how the next new block comes out without help, not by how an old one looks.
- The lead agent does no job of the factory, and never patches what an agent made.
- The way of working improves by climbing one score, quality less money, with a contest each round between the present version and one with a single change. The lead agent's own ideas must win a contest too.
- **What the owner has decided is no contest.** It goes straight into the champion's texts (24 December: "Put my decisions in"). Contests are for open questions only: which model, how many neighbours one agent does, how to fill what no photo shows. Put in on that day, after round 11: both walls of a corner, painted side walls, a second photo of the same building, no photo without a board, things that hang out as real shapes, no half words, no banister smeared over steps. Whoever adds a decision here checks the champion's texts against it the same day.
- **Every part of the factory may be the cause**: librarian, surveyor, photo, model, effort, not only the builder's text. The owner wants bold thinking without having to step in (24 December). So the teacher judges every hand after each round and names its boldest idea (`beyond`). Only the inspector and the goal are out of its reach. Next to build: a test of limits, which builds the same houses again with one thing changed at a time (nothing at all, a stronger model, more looks, no example, a cleaned photo), to see where the points are.
- The unit is a street face, not a building: neighbours resemble each other, and an agent that sees them together works better and cheaper. (The first contest tests this.)
- **The owner trains the inspector; the inspector grades the climb; the climb runs by itself.** The owner's grades (`factory/owner-grades.json`) are the measure. The inspector's instructions change only to come closer to them (`factory/calibrate.ts`), never to lift a score. After some rounds the owner grades new buildings, which show whether the inspector still sees as the owner does.
- There is no fixed budget for the climb: keep going, and report what it costs. Each round keeps its own cap. Work on the viewer is apart from it.
- Levels of a photo should be set on the front itself, not on the whole picture (in the queue as a challenger).
- Record how vehicles stand (where the wheels touch, which way they point) and every kind of ground that shows, such as dirt, grass and parks (`read-things.prompt.md`). Before 24 December only the paving of the roadway was asked for.
- **A wall that the photo shows gets built, not only the front.** 101 Front Street got 27 although its front is good: "What about the side of the building? It's in the photo, but it got totally lost in the model". 56 Perry Street has the same fault and got 66 the first time, when the page said side walls do not count: that grade is out.
- The owner's 0 for 434 East 120 Street is not used: the model is the right house, but was made from the neighbour's photo, and the grading page showed that photo. The database listed a photo of lot 32 first for this lot, so the foreman never saw the lot's own. The draw now puts the photo with the lot's own number first. A grading page must show the lot's own photo.
- **The climb builds and grades buildings, nothing else.** Vehicles, people and goods go back into the street, as was always planned, but as a job of their own, with its own contest. Round 9 mixed the two: a broken car lost the round for the house behind it.
- For that later job: only what shows whole in the photo, placed by where its wheels touch the ground and set along the curb, with one ready body for each kind of vehicle that is stretched to fit. A person is cut out and stands as a flat object where that looks well, or is left in the photo; never distorted.
- People in the photos are part of their charm. Painting them out leaves smears; distorted people are worse. See `factory/ideas.md`.
- The pieces to build are drawn at random, so that nobody can fall in love with a block.
- Do not keep, restore, convert or re-read anything only to save an old block.

These hold until the owner changes them. Add each new one here on the day it is made; a chat is not a place to keep it. The owner makes only the large choices, about look, scope and money, and expects the rest to be decided by whoever does the work.

## Question the design

The owner, 24 December: an AI builds to a constraint or raises a number, but rarely stops to ask whether the design was right in the first place, or whether the constraint should be questioned. The owner should not have to keep stepping in for that. So `factory/outside.ts` does it, and the climb stops until it is done. The lead tests its first proposal and takes its questions to the owner.

## The goal

- A walkable, plausible street view of New York in **January 1940**, made from the 1940 tax photos. Sunny, dry streets. Snow may come later as a setting.
- "More Google Street View than Mario Kart", and "better than a 90s video game". It is not a game.
- The ground has its real slopes: "We definitely need elevation data, or it's not New York." Use a ready data file first; an old map only where the ground has changed since.
- Two things have to come out of the pilot: working code, and a process that can later cover the whole city. The second counts as much as the first.
- The process must be **much cheaper** than the first build, which ran all night.
- $1 to $3 a building is too expensive (24 December). The first agent on Perry Street spent $4.58 on four houses, repairs to a fifth and the job sheet: $1.50 reloading its memory after pauses, $1.27 rereading its own conversation at every step, $0.81 taking in photos, files and results, $1.01 writing. The finished models are only about 8% of what it wrote, about 1 cent of text a house. So: programs around one or two short model calls a house, not an agent with a long conversation; proposed target $0.15.
- "Factory" means a set of agents and how they work together, not a chain of programs (24 December). Each agent has one job, a short life and the photo itself before it; it hands on finished work, never its memory or a description of the photo. Programs are tools the agents use.
- Reuse whole examples, not a kit of parts (the owner's idea, 24 December). A **model librarian** keeps canonical buildings, and pieces such as stoops, fire escapes and signs, each with a picture, its place and its adjustable shape; the nearest places are searched first. If one fits, Sonnet adjusts it; if not, **Opus builds it from scratch** ("Part of the reason I'm doing this project is because the new Opus is supposed to be so good at 3D modeling and visuals") and the librarian takes it in. Only shapes are reused: every building wears its own photo.
- Do not write a script for what a cheap model can say while it already has the photo before it (24 December: "you're writing too many scripts when a cheaper model that already has context of the image would do"). Which house, which points, which windows, what repeats, what is wrong: ask the model, in one call. Programs only do what is exact and free: solve the camera, build the shape, lay the photo on it, draw the result.
- Watch the rate as well as the sum (24 December: "You are burning usage very quickly"): at most two agents at a time, fresh ones with short tasks, and a price told before each batch.
- Do not change the way of working while the owner is judging it (24 December: "How am I to evaluate the solution if you are changing approaches in the middle?"). Finish a stretch in one way, put it on the page, say exactly which part to judge and what it cost, then wait.
- It must **learn** from every block: new shapes, objects, landmarks, odd things, and its own mistakes. See [learn.md](learn.md).
- **A contest runs on up to six new, random street faces** (25 December), until the lead is larger than luck. The champion against itself came out up to 6 points apart on one face, so a limit of 2 points was picking winners by chance.
- **No fixed set of test houses.** The owner on a proposal to measure on the same 24: "I feel like asking you to test on the same set of photos is how we started this project, where I gave you 3 blocks to test on. And then you just ended up building those blocks." To see progress, let an old version meet the newest on fresh streets.
- **A visitor normally stands in the road**, where Google's car drives (25 December, after seeing one row from both places). So buildings are built and judged for that view, about 9 m from the front. The sidewalk close by the wall is an extra: no money goes into what shows only there. This replaces the older rule to judge things that stick out from the sidewalk; they are now judged from the road, from both sides.
- **Blocks 2215 (Marble Hill) and 1390 (East 75 and 76 Street) as challenges** (25 December). The climb draws a random row on each, once, in an ordinary contest (`factory/challenges.json`), and never again. They are not blocks to finish.

## Photos

- The photos lead. Wherever a photo shows a wall, the scene shows the photo. Drawing is only for what no photo shows. Reject as few photos as possible.
- One photo gives several faces of several buildings, blank side walls with painted advertisements included. Walls are rarely plain rectangles: follow crowns, steps, curves and things that stick out.
- No invented or generic signs. Never show half a word of a sign that is partly hidden.
- What stands in front of a building must not be pressed flat into its wall.
- One corner photo should give both its faces. Try, even when a sign or banner is hard to read.
- Paving comes from the photos: 544 Hudson Street stands on stone block in its photo, and got asphalt.

- The pointer on the board shows which building a photo is for (the owner, of 434 East 120 Street). A model of another building is worth 0. In round 12 a whole row was built one lot off, and still won until the lead looked. So a checker now asks whether it is the right house, and gives 0 if not ("Add the building check", 24 December).

## How to work

- Small expert agents side by side, each with one job sheet. Not one long line of work.
- One agent for each photo, in one conversation, with several questions. Never two agents for one photo.
- Prefer one pass with a better model to many loops. Name models by their short name, such as `sonnet`, so that the newest is used.
- Keep everything that was read, and push it: [keep-everything.md](keep-everything.md).
- A tester who built nothing checks each block. The owner cannot check everything.
- This chat is not a record. Anyone must be able to start from [START-HERE.md](../START-HERE.md) alone.
- Run the speed check seldom: once for a finished block, not after small changes.
- Tell the owner when a tested version of good quality exists, not at every step.

- Keep track of every source, for a credits page later and so that agents can fetch from it again: [sources.md](sources.md).

## Look

- **Black and white by default** (23 December 2026). The owner gave up on colour: "you just made everything orange rather than having actual differentiated color." Judge every picture in black and white. The switch to colour stays.
- **Colour from colourised photos only.** Never pay a model to colourise photos for this. But visitors of the site have had many colourised already: `https://photos.1940s.nyc/colorized/<photo id>.jpg`, small pictures (about 450 by 680). 88 of the 176 photos of blocks 59, 289, 621, 622 and 1049 have one. They show what our guesses lack: red beside cream beside brown, and grey streets. A photo without one gives 404. Never ask the site's API for one: that would order and charge a new one.
- **No game of telephone** (owner, 23 December). Do not let one model describe a thing in words and another step build it from the words. Whatever has a shape of its own is modelled by an agent that looks at the photo itself, and that compares its model with the photo, seen from the photo's own camera, until they agree. Lists of what is in a photo serve to find the work and to check that nothing was forgotten, not to give the shape.
- **Test: whole buildings modelled straight from the photo** (owner, 24 December). The road from description to kit to code saves a model from building a box, which would not cost much. So agents model whole buildings from the photo, and the photo is projected back onto the model. It is about everything the kit of parts cannot build, not about marquees. Work on fire escapes, stoops and colour within the old way waits for the result.
- A marquee must look like the one in the photo, not like a flat picture or a plain box (22-24 Division Street: "looks terrible"). Judge things that stick out from both sides.
- The owner on 23 December: the Bowery "looks pretty darn good", and the signs that stick out are "much better".
- Photos give brightness only. Hue comes from our guessed colours and from the light around: sun, sky, and what the surroundings reflect. A white building must not look plain grey. See [light-and-colour.md](light-and-colour.md). Shadows stay where the photos have them. The light should be dramatic and colourful.
- Do not make the scene poorer to save triangles. The owner found the structures "incredibly simple" and the limit too low; it runs smoothly on a MacBook M1. See [keep-it-fast.md](keep-it-fast.md).
- Stepping from point to point by default, with free walking as an option. A sky.
- **A history website, not a video game** (25 December, on 11-19 West 19 Street, graded 45): "if we were, say, making a video game, this would be a passable low-res model, but I'm making a history website, and this seems to leave out most of the historic details like the gargoyles and realism." Carved heads, capitals and other ornament that the photo shows must stay.
- **A library of textures for what no photo shows** (25 December, on 124 East 71 Street): "Seems like you should generate a library of textures to use on the elements that are missing the photographs, like these stairs and the banisters."

## Street objects

- Record all of them, decide later whether to build or buy. Nothing is thrown out.
- Trees come first. Traffic lights are wanted.
- **Buy nothing for now.** The first cars, made by hand, were turned down. The proposal in [vehicle-models.md](vehicle-models.md) is on hold.
- Street signs help people find their way, so they stay, but they must be good. No thin invented signs. See [street-signs.md](street-signs.md).
- Signs must hang from something that could hold them, have some thickness, and hang a little differently each time: "it seems like they hung them any which way that they wanted". Bent ones curve along their length, not across it. Rivets show.
- No puddles on West Street: the owner took them for "weird splotches", and the day is dry.

## The rebuild

- The owner gave the go-ahead: "Encode the rules and prove that these blocks can be built with the rules. If successful, try block 289 as a challenge." Block 289 lies between the Bowery, Bayard, Chrystie and Division Streets.
- Block 289 was chosen because it is hard: "Many of the photos were taken at bizarre angles, and there are a lot of protrusions. So I thought it would be a good challenge to find how to handle some oddities." The result that counts is a general way to handle such photos and things that stick out, tested here and written into the job sheets, not hand corrections for this one block.
- The speed check runs once for a finished block, not after every change.

## Seeing the factory work

- The main agent is the lead: "You don't need to do everything. You're supposed to delegate and run the factory." It hands each job to an agent with one job sheet and the smallest model that does it well, runs independent jobs at the same time, checks what comes back, and decides. It does not match photos, inspect sheets or fix single lots itself.
- The owner wants to see how the agents and the steps run, "to know that it's a factory and not just one Opus agent": a flame graph or something like it, from data we have or from a service such as Datadog. It must show whether work runs in parallel, whether time and money are spent well, and whether each task has a model of the right size.

## Fronts from an image model

- Allowed for hopeless fronts only: "if we have a good threshold for what is hopeless and a budget. Like we can only use this on a small percentage of photos." Block 289 is "a particularly bad block"; the budget counts for the whole city.
- The model must not flatten signs that stick out, and must take away everything in front of the building, so that the wall is seen clean.
- Nano Banana was only an example. Other models, or cheaper batch variants, may be tried when this grows, so the model must be easy to swap.
- Such a front is marked as partly invented, and its lettering is checked against the photo.

- **Painting whole street views was studied by the owner and does not work well enough** (24 December, $6.10, https://claude.ai/artifact/HU4QC3gWzL41hpKitfzpoP, only the owner can open it). An image model given the tax photos, building outlines and heights paints a convincing street all round, but 4 of 15 buildings on Bleecker Street and 7 of 13 on Perry Street were wrong: lost floors, changed signs, doors made up. The mistakes look plausible, so they show only beside the photo. Manhattan at one view every 10 m would cost $13,000 to $16,000, before repaints. The cheaper models did worse.
- What the owner still sees in it, untested: use the model once per building instead, to clean up the tax photo before it goes on the 3D model. Each result can be checked against one photo. A guess at the price is 2 to 4 cents a building.
- **That test was run the same day** ($0.41, six photos, two models): the lower part of the photo goes in, and the model takes away only what stands in front (cars, trucks, people, number board). All six came back believable from both models. Outside the covered parts nothing moved, and signs and windows stayed the same. Nano Banana 3 costs about 6 cents, Muse Image 2 costs 1 cent and does about as well. What was covered is still a guess: at 9 West 19 Street the two models put different doors behind the truck. Because the photo keeps its angle and its corners, it can take the place of the original with no other change. The owner is willing to look at it but has not decided (24 December): the image model is paid in cash, about $7,000 for every building of the city, while the agents run on a Claude subscription, so the two prices cannot simply be compared. Until the owner decides, the rule above stands: it may be shown side by side, and must not become part of the champion.
- **One row was then built both ways** (25 December, West 19 Street, four buildings; $0.08 cash, about $2.40 of Claude usage). Graded side by side, without being told which is which, the cleaned photos gave 58.8 and the originals 56. Where the photo looks straight at the front it helped: 70 against 63, and 74 against 64. On steep photos it did not: 41 against 47, and 50 against 50, since a steep strip of ground floor stays blurred however clean it is. The same original models had 61.8 a day before, so 3 points on one row is within the inspector's wobble. If it is ever used: clean the lower square of the photo, take over only what clearly changed, and show the foreman, the surveyor and the checker the original, since the white pointer goes too.
- **Report cash and Claude usage apart**, never as one sum: Claude usage is a list price that the subscription covers, an image model is a bill.
- **Small, far-off fronts are candidates for the image model** (25 December, on 83 Maiden Lane): "This image is very small, so it might need processing through our image model, meeting our hopeless criteria." Still open: the limit for hopeless and the budget. Until both are set, no image model in the climb.

## By-products

- **A log with pictures of how this was built**, for a blog post at the end: [build-log](../build-log/README.md). Add to it whenever a step gives something worth showing.
- Business names with a detailed description in plain words, such as "Polish soup restaurant", not "restaurant". No fixed categories: sorting them is a later project of its own.
- Better photo locations, as a file for the owner to approve.

## Never, without asking the owner

- Run many requests through OpenRouter. The owner gave the cloud environment a key, for one-off jobs such as a font sheet. "Don't run requests for a large portion of buildings."
- Write to the production database. Reading is allowed.
- Download a photo a second time onto the same machine. A new machine fetches what it needs from the originals, which are safe in S3.
- Commit original photos, or other large files. There are terabytes of photos. Large data that has to be kept goes to S3, once the owner has given access; Git is for records and code.
- Ask Google Street View for pictures. Its terms rule out this use.
- Buy anything, or raise a subscription.
- Open a pull request, or publish anything where others can see it.
- Read block and lot from the sign in the photo. The database has them.

## Open for the owner

- Build or buy, for each type of object.
- Rights: commercial use of the tax photos may need a contract with the Municipal Archives. To settle before a public launch.
- Access to S3 for large data. Nothing needs it yet: whatever is not in Git can be downloaded or made again.

## First run of the agent factory (Perry Street, nine houses)

- $3.71 for agents: foreman $0.12; seven adjusted by Sonnet at $0.25 to $0.34 (average $0.29); two from scratch by Opus at $0.93 and $0.65, the second stopped by its limit with a usable model. From scratch cost about $3 before.
- The lead agent did the inspector's and librarian's work itself. That was a mistake: it cost $4.77, more than all the agents, and took the batch to about $8.50 against the owner's limit of $5. A batch's price must count the lead agent. Those roles and the teacher are untested.
- A corner house needs a photo of its own that shows it well: 56 Perry was taken from its neighbour's steep photo and is smeared.

## After the first factory batch (owner's comments)

- The way buildings are modelled is mostly right. The weak point is the photo on the model, above all where the photo was taken at a steep angle: 82 Perry shows pieces of windows next to windows.
- The lead agent keeps its hands out of the factory. If a job belongs to a role, hire the role. The lead agent changes rules and tools, sets the price and shows results.
- Cause found at 82 Perry: the builders' limit for a miss is 6 thousandths of the photo's width. That front is so foreshortened that one thousandth is about 7 cm of wall, so a miss within the limit still moves a window by 40 cm. A miss has to be measured on the wall, not in the photo.
- Test on 82 and 56 Perry, both worst cases: straighten the front first, read openings off its ruler, model the glass where the photo is steep (over 50 degrees), and let a surveyor choose the photo. Windows line up, and the heights read from the photos are within 4% of the city's. Agents: $1.82 for two houses (surveyor $0.13 and $0.20, builder $0.70 each, inspector $0.10 for both). This is the way from now on.
- The owner wants the way of working and every agent's instructions in the repository, and code that is no longer used removed.
- The owner is a photographer and wants photographic controls over the black and white picture.
- The owner wants to see where recorded street objects will go, as markers, before they are built.
- This is still a feasibility study. A way of working that is not the way of the future is a failed experiment: throw it out, keep no legacy. The photo fronts and drawn fronts go; a building the factory has not reached is a plain block.
- **Every reading of a photo collects all it can.** Every photo of the city will be read, and it is paid for once. No question tells the reader to leave anything out, sets a limit on how much to list, or offers a list to choose from. What is not sure is recorded as not sure. What was read is never deleted, also when the method it was read for is thrown out.
- **Survey now, categorize later.** This is all of New York City, and nobody knows what will turn up. A question about a photo never gives a list of kinds to choose from: the reader describes what is there in its own words and says when it is not sure. Kinds are made afterwards, from everything that was found, when objects are to be built. No script sorts words. No extra checks on street objects: the owner cares less about them.
