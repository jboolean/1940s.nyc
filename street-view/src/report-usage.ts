import { readFile } from 'node:fs/promises';
import { usageLogFile } from './paths.ts';

type Call = {
  purpose: string;
  model: string;
  size: string | number;
  valid: boolean;
  input: number;
  cacheWrite: number;
  cacheRead: number;
  output: number;
};

const calls = (await readFile(usageLogFile, 'utf8'))
  .trim()
  .split('\n')
  .map((line) => JSON.parse(line) as Call);

const sum = (
  group: Call[],
  field: 'input' | 'cacheWrite' | 'cacheRead' | 'output'
) => group.reduce((total, call) => total + call[field], 0);

const groups = Map.groupBy(
  calls,
  ({ purpose, model, size }) => `${purpose}, ${model} at ${size}`
);
console.table(
  Object.fromEntries(
    [...groups, ['all', calls] as const].map(([name, group]) => {
      const valid = group.filter((call) => call.valid).length;
      const total =
        sum(group, 'input') +
        sum(group, 'cacheWrite') +
        sum(group, 'cacheRead') +
        sum(group, 'output');
      return [
        name,
        {
          calls: group.length,
          valid,
          input: sum(group, 'input'),
          cacheWrite: sum(group, 'cacheWrite'),
          cacheRead: sum(group, 'cacheRead'),
          output: sum(group, 'output'),
          perValidReading: Math.round(total / valid),
        },
      ];
    })
  )
);
