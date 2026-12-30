import { readFileSync } from 'fs';

type Success = { readonly kind: 'success'; readonly value: string };
type Failure = { readonly kind: 'failure'; readonly error: Error };
type Result = Success | Failure;

interface Reader {
  readonly path: string;
  read(): Result;
}

export class FileReader implements Reader {
  public constructor(public readonly path: string) {
  }

  public read(): Result {
    try {
      return { kind: 'success', value: readFileSync(this.path, 'utf8') };
    } catch (error) {
      return {
        kind: 'failure',
        error: error instanceof Error ? error : new Error('unknown'),
      };
    }
  }
}

// Read the files one by one.
export function readAll(paths: readonly string[]): Result[] {
  const results: Result[] = [];
  const usage = `
        literal {
  literal it's
  literal ${paths.map((path) => `
 literal ${path}`)} literal`;
  console.log(usage);
  for (const path of paths) {
    const result = new FileReader(path).read();
    if (result.kind === 'success') {
      results.push(result);
    } else {
      throw result.error;
    }
  }
  return results;
}

export const DEFAULT_PATHS: readonly string[] = [
  'a.txt',
  'b.txt',
];

// Control statements without braces.
export function sumUntil(limit: number): number {
  let total = 0;
  for (let i = 0; i < limit; i++)
    if (i > 2)
      total += i;
    else if (i > 1)
      total--;
    else
      total++;
  while (total > 9)
    total--;
  if (total > 5)
  {
    total = 5;
  }
  return total;
}

// Statements in several lines.
function countDown(limit: number): number {
  switch (limit) {
    case 1:
    case 2: {
      limit += 1;
      break;
    }
    default:
      if (limit > 1 &&
        limit < 9)
        limit -= 1;
      break;
  }
  const sum = limit +
    1;
  return sum;
}

type Level =
  | 'low'
  | 'high';

const level: Level = countDown([1, 2]
  .map((value) => value * 2)
  .length) > 1 ?
  'high' :
  'low';
console.log(level);
