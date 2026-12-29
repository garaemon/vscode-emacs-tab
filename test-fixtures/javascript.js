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
