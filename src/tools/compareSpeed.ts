/**
 * Write a report that compares the speed of this checkout with another one. The arguments are the
 * directory of the other checkout and the filename of the report.
 */
import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { ISpeed, parseSpeeds } from './measurements';
import { listMeasuredLanguages } from './speedCases';
import { createSpeedReport, findMedianSpeeds } from './speedReport';

const HEAD_DIRECTORY = path.resolve(__dirname, '../..');
const ROUND_COUNT = 3;

function measureSpeeds(root: string): ISpeed[] {
  return parseSpeeds(execFileSync(
    process.execPath, [path.join(__dirname, 'measureSpeed.js'), root],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }));
}

/** @return true if the checkout has the module that the measurement calls. */
function canMeasure(root: string): boolean {
  return fs.existsSync(path.join(root, 'out', 'indentDecider.js'));
}

function writeReport(baseDirectory: string, reportFilename: string): void {
  const hasBase = canMeasure(baseDirectory);
  // The speed of a computer changes over time, so the rounds alternate between the checkouts.
  const rounds = Array.from({ length: ROUND_COUNT }, () => ({
    base: hasBase ? measureSpeeds(baseDirectory) : [],
    head: measureSpeeds(HEAD_DIRECTORY),
  }));
  fs.writeFileSync(reportFilename, createSpeedReport(
    listMeasuredLanguages(), findMedianSpeeds(rounds.map(({ base }) => base)),
    findMedianSpeeds(rounds.map(({ head }) => head))));
}

const [baseDirectory, reportFilename] = process.argv.slice(2);
if (baseDirectory === undefined || reportFilename === undefined) {
  throw new Error('Usage: node compareSpeed.js <base directory> <report file>');
}
writeReport(path.resolve(baseDirectory), reportFilename);
