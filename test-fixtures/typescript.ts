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
