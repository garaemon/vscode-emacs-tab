/** The work of one press of Tab. */
export interface IWorkCount {
  readonly name: string;
  readonly lineCount: number;
  readonly parseCount: number;
  /** The calls of functions of the extension. The dependencies do not count. */
  readonly callCount: number;
}

/** The time of one press of Tab. */
export interface ISpeed {
  readonly name: string;
  readonly milliseconds: number;
}

/** Parse the output of countWork.ts. Throw an error if it has another shape. */
export function parseWorkCounts(json: string): IWorkCount[] {
  return parseList(json, (item: unknown): item is IWorkCount =>
    hasName(item) && hasNumbers(item, ['lineCount', 'parseCount', 'callCount']));
}

/** Parse the output of measureSpeed.ts. Throw an error if it has another shape. */
export function parseSpeeds(json: string): ISpeed[] {
  return parseList(json, (item: unknown): item is ISpeed =>
    hasName(item) && hasNumbers(item, ['milliseconds']));
}

function parseList<T>(json: string, isItem: (item: unknown) => item is T): T[] {
  const list: unknown = JSON.parse(json);
  if (!Array.isArray(list) || !list.every(isItem)) {
    throw new Error(`Unexpected measurements: ${json}`);
  }
  return list;
}

function hasName(item: unknown): item is object {
  return typeof item === 'object' && item !== null &&
    typeof Object.entries(item).find(([key]) => key === 'name')?.[1] === 'string';
}

function hasNumbers(item: object, keys: readonly string[]): boolean {
  const values = new Map<string, unknown>(Object.entries(item));
  return keys.every((key) => typeof values.get(key) === 'number');
}
