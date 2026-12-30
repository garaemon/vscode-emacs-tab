'use strict';

const fs = require('fs');

const DEFAULTS = {
  retries: 3,
  codes: [
    200,
    204,
  ],
  nested: {
    enabled: true,
  },
};

class Client {
  constructor(options) {
    this.options = { ...DEFAULTS, ...options };
  }

  async fetchAll(urls) {
    const results = [];
    const usage = `
        literal {
  literal it's
  literal ${urls.map((url) => `
 literal ${url}`)} literal`;
    for (const url of urls) {
      try {
        results.push(await fetch(url));
      } catch (error) {
        console.error(error);
      }
    }
    return results;
  }
}

/**
 * Write a report of the failed requests.
 */
function report(responses) {
  const failed = responses.filter((response) => {
    return !DEFAULTS.codes.includes(response.status);
  });
  if (failed.length === 0) {
    return;
  } else {
    fs.writeFileSync(
      'report.json',
      JSON.stringify(failed));
  }
}

new Client({ retries: 1 }).fetchAll([]).then((responses) => {
  report(responses);
});

module.exports = { Client };

// Control statements without braces.
function sumUntil(limit) {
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
