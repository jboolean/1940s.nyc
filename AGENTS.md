# Lessons for coding agents

## CI failures: check GitHub first, not local files

When asked to fix CI failures, **do not** start by reading workflow YAML files, package.json, or other local configuration. Instead:

1. Run `gh run list` to see recent run statuses
2. Run `gh run view <id> --log` or `gh run view <id> --log --job <job>` to get the actual failure output
3. Only after seeing the error should you examine relevant local files

Rationale: CI runs remotely — the local files may not reflect what's happening on the runner. The actual error message is the fastest path to the root cause.

## The 1940 street view: the product is the factory, not a block

The owner has had to say this many times. Read it before any work in `street-view/`.

- **Build a factory that builds the city.** It is a set of agents that turns tax photos into buildings for all of Manhattan, without help. Blocks and houses are only test pieces, thrown away and built again.
- **All building goes through the climb: `node factory/climb.ts`.** Each round, two versions of the way of working (champion and challenger, one thing different) build the same street face, drawn at random from blocks never seen. A blind inspector, trained on the owner's own grades, scores both. The better one stays, and the teacher designs the next challenger. There is one number to raise: quality (0 to 100) less money (`factory/goal.json`).
- **Asked for a block, a house or a repair? Do not build it. Run the climb**, and say so. The command takes no address on purpose. A fault someone points out is a hint for the next challenger, never a repair.
- **The owner's decisions are no contest.** Put them into `factory/champion/` the day they are made, and check its texts against `process/decisions.md`. Contests are for open questions.
- **No other change without a contest.** That holds for you too: a better prompt, model or tool goes into `factory/queue/` and must win a contest. Never edit `factory/champion/` by hand for anything else, nor the inspector or the goal to make a score look better: a change of those is the owner's to decide.
- **Before you start and before you report, read `factory/SCORES.md`.** Report the climb: the score, what won, what lost, the price. If a day's work did not run a round or make rounds better, it was off course.
- **Keep your hands out of it.** The lead agent does no role's job, starts no role by hand and patches no result. It runs rounds, and builds the good ones of the teacher's bolder ideas (`beyond` in `factory/rounds/`) as challengers.
- **Survey now, categorize later.** Every photo is read once and paid for once, so record all that is in it, in free words. No fixed lists, nothing left out, nothing read is thrown away.

Read `street-view/START-HERE.md` first. It says where the work stands and how to set up a machine. Put new decisions of the owner in `street-view/process/decisions.md`; do not leave them in the chat.
