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

interface IListProps<T> {
  readonly names: readonly T[];
  readonly isLoading: boolean;
  readonly onSelect: (name: T | null) => void;
}

const identity = <T,>(value: T): T => value;

export function GreetingList({ names, isLoading, onSelect }: IListProps<string>) {
  if (isLoading) {
    return <p>
      Loading...
    </p>;
  }
  return (
    <>
      <h1 className="title">It's a list (of greetings</h1>
      <ul
        className="list"
        style={{
          color: 'red',
        }}
        onClick={() => {
          onSelect(null);
        }}
      >
        {/* A comment </ul> */}
        {names.map((name) => (
          <li key={name}>
            Hello, <b>{name}</b>
            if you see this: http://example.com
            <Select<string>
              name={identity(name)}
              icon={<img src="a.png" />}
            />
          </li>
        ))}
        {names.length > 0 ? (
          <li>End</li>
        ) : null}
      </ul>
    </>
  );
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
