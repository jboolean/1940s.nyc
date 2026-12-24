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
- **Never mend a building or a block.** A fault is a question about the process: which instruction, tool or handover let it through? Change that, and prove it on buildings the factory has never seen.
- **The factory must teach itself.** Every round ends with the teacher changing the instructions from the faults found, and the next round's score on new buildings shows if it helped. A round without that step is not finished. Writing the step down is not doing it.
- **Keep your hands out of it.** The lead agent does no role's job, starts no role by hand and patches no result. It improves the factory.
- **Survey now, categorize later.** Every photo is read once and paid for once, so record all that is in it, in free words. No fixed lists, nothing left out, nothing read is thrown away.
- **Report by score**: share right the first time, share right at all, cost per building, faults by the step that caused them. A prettier street is not progress.

Read `street-view/START-HERE.md` first. It says where the work stands and how to set up a machine. Put new decisions of the owner in `street-view/process/decisions.md`; do not leave them in the chat.
