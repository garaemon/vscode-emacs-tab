import { hasStatements, IMachine, IRule, listRules } from '../../indent/machine';

/**
 * Find the mistakes in a transition table that the types allow. An empty list means that every
 * context can be entered and left, and that every rule can match.
 */
export function findTableProblems<C extends string>(machine: IMachine<C>): string[] {
  const reachable = findReachableContexts(machine);
  return listContexts(machine).flatMap((name) => {
    const rules = listRules(machine, name);
    const problems: string[] = [];
    if (!reachable.has(name)) {
      problems.push(`${name}: no rule opens it`);
    }
    if (!isOutermostContext(machine, name) && !hasExit(machine, name)) {
      problems.push(`${name}: no rule leaves it`);
    }
    if (rules.some((rule) => new RegExp(`^(?:${rule.match.source})$`).test(''))) {
      problems.push(`${name}: a rule matches an empty string`);
    }
    // A context can replace a shared rule on purpose.
    const hiddenRules = findDuplicateRules(machine.contexts[name].rules)
      .map((rule) => `${name}: "${rule.name}" is never used`);
    return [...problems, ...hiddenRules];
  }).concat(findDuplicateRules(machine.sharedRules)
    .map((rule) => `shared rules: "${rule.name}" is never used`));
}

/** The whole file is in the start context, or in the one that replaces it. */
function isOutermostContext<C extends string>(machine: IMachine<C>, name: C): boolean {
  return name === machine.start || listRules(machine, machine.start)
    .some(({ action }) => action.kind === 'replace' && action.to === name);
}

function findDuplicateRules<C extends string>(rules: readonly IRule<C>[]): IRule<C>[] {
  const conditions = rules.map((rule) => [rule.match, rule.when, rule.after].join(' '));
  return rules.filter((_, index) => conditions.indexOf(conditions[index]) !== index);
}

export function listContexts<C extends string>(machine: IMachine<C>): C[] {
  return Object.keys(machine.contexts) as C[];
}

function findReachableContexts<C extends string>(machine: IMachine<C>): ReadonlySet<C> {
  const reachable = new Set([machine.start]);
  // The loop also visits the names that it adds.
  for (const name of reachable) {
    for (const { action } of listRules(machine, name)) {
      if (action.kind === 'push' || action.kind === 'replace' || action.kind === 'awaitText') {
        reachable.add(action.to);
      }
    }
  }
  return reachable;
}

function hasExit<C extends string>(machine: IMachine<C>, name: C): boolean {
  const context = machine.contexts[name];
  if (!hasStatements(context) && context.endsAtLineBreak) {
    return true;
  }
  const hasOwnCloser = listContexts(machine).flatMap((other) => listRules(machine, other))
    .some(({ action }) => (action.kind === 'push' || action.kind === 'awaitText') &&
      action.to === name && action.closer);
  return hasOwnCloser || listRules(machine, name).some(({ action }) =>
    action.kind === 'replace' && action.to !== name ||
    action.kind === 'close' && (action.closes.includes(name) || action.through.includes(name)));
}
