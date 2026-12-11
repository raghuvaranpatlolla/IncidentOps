import { run } from 'jest';
await run(['--runInBand', ...process.argv.slice(2)]);
