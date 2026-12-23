# See the factory work

One page that shows who worked when, on which size of model, and at what list price. To make it:

    node src/factory-timeline.ts --transcripts ~/.claude/projects/PROJECT --html /tmp/timeline.html --json /tmp/timeline.json

Open the HTML file in a browser. It needs no network. `PROJECT` is the folder that Claude Code keeps for this repository; its name is the repository's path with dashes. Without `--transcripts` the page shows only the scripts' calls, from `data/usage.jsonl`. `--usage` names another log. The file holds agent titles, tool names, times, models, tokens and photo identifiers, never the text of a conversation or a command. Titles are free text, so look at them before the page is shown to others.

## What it shows

- A lane for the lead agent, one for each helper agent, and as many for the scripts as their calls ran at once. Bars are coloured by model size; grey is waiting for a program or a tool. Idle stretches over 10 minutes are folded.
- How many workers ran at once, how long the lead worked alone, and the cost by model and by kind of task.
- A short list of things that stand out.

## What it cannot see

- What a tool does inside itself, such as the small model behind web search, and the summaries made when a conversation grows too long.
- A program left running in the background: only the short call that started it.
- How long each model call of an agent took. It is worked out from the time stamps before and after.
- The owner's bill. Prices are list prices; the work runs on a subscription.
- How long the cache of a script's call was kept. The cheaper 5 minutes is assumed.
- Work of sessions on other machines, unless their logs are in the folder.

The kind of a helper's task is guessed from its title (`helperTask` in `src/factoryStats.ts`), so give each agent a title that says whether it builds, tests or tries something.
