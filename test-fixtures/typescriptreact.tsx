import * as React from 'react';

interface IGreetingProps {
  readonly name: string;
  readonly isLoud?: boolean;
}

export function Greeting(props: IGreetingProps): JSX.Element {
  const [isOpen, setOpen] = React.useState<boolean>(false);
  const style = css`
        literal {
  literal it's
 literal`;

  const toggle = (): void => {
    setOpen(!isOpen);
  };

  if (props.isLoud) {
    return <h1>{props.name}</h1>;
  }

  return (
    <button type="button" onClick={toggle}>{props.name}</button>
  );
}

export const NAMES: readonly string[] = [
  'Alice',
  'Bob',
];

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
