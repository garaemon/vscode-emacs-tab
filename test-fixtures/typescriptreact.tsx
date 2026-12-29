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
