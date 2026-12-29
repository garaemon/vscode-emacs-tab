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
