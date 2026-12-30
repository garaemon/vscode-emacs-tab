import React, { useState } from 'react';

export function Counter({ initialCount }) {
  const [count, setCount] = useState(initialCount);
  const style = css`
        literal {
  literal it's
 literal`;

  const increment = () => {
    setCount((current) => current + 1);
  };

  if (count > 10) {
    return <strong>Too many</strong>;
  }

  return (
    <button type="button" onClick={increment}>{count}</button>
  );
}

export const App = () => {
  const counts = [
    1,
    2,
  ];
  return counts.map((count) => {
    return <Counter key={count} initialCount={count} />;
  });
};

export function CounterList({ names, isLoading, onSelect }) {
  if (isLoading) {
    return <p>
      Loading...
    </p>;
  }
  return (
    <>
      <h1 className="title">It's a list (of counters</h1>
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
            <Counter
              initialCount={1}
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
function countDown(limit) {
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

countDown([1, 2]
  .map((value) => value * 2)
  .reduce((sum, value) => sum + value));
