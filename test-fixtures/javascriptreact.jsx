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
