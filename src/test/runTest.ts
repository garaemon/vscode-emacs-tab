import * as path from 'path';
import { runTests } from '@vscode/test-electron';

async function main() {
  try {
    await runTests({
      extensionDevelopmentPath: path.resolve(__dirname, '../../'),
      extensionTestsPath: path.resolve(__dirname, './suite/index'),
      // Use an already downloaded VSCode if it is specified.
      vscodeExecutablePath: process.env.VSCODE_EXECUTABLE_PATH,
      launchArgs: ['--disable-extensions', '--no-sandbox'],
    });
  } catch (err) {
    console.error('Failed to run tests', err);
    process.exit(1);
  }
}

main();
