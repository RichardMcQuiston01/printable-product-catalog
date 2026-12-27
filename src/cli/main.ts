import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

import { runCli } from './run.js';

const require = createRequire(import.meta.url);
const { version } = require('../package.json') as { version: string };

const exitCode = await runCli(process.argv.slice(2), {
  version,
  cwd: process.cwd(),
  stdout: (text) => void process.stdout.write(text),
  stderr: (text) => void process.stderr.write(text),
  readText: (path) => readFile(path, 'utf8'),
  writeFile: (path, content) => writeFile(path, content),
  makeDirectory: async (path) => void (await mkdir(path, { recursive: true })),
});
process.exitCode = exitCode;
