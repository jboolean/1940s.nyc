# Lessons for coding agents

## CI failures: check GitHub first, not local files

When asked to fix CI failures, **do not** start by reading workflow YAML files, package.json, or other local configuration. Instead:

1. Run `gh run list` to see recent run statuses
2. Run `gh run view <id> --log` or `gh run view <id> --log --job <job>` to get the actual failure output
3. Only after seeing the error should you examine relevant local files

Rationale: CI runs remotely — the local files may not reflect what's happening on the runner. The actual error message is the fastest path to the root cause.

## Work on the 1940 street view

Read `street-view/START-HERE.md` first. It says where the work stands, what the owner decided and how to set up a machine. Put new decisions of the owner in `street-view/process/decisions.md`; do not leave them in the chat.
