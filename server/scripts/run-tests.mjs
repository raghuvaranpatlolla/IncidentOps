import { run } from 'jest';
await run(['--runInBand', '--roots', 'tests', ...process.argv.slice(2)]);
