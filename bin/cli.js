#!/usr/bin/env node

'use strict';

const path = require('path');
const { program } = require('commander');
const { version } = require('../package.json');
const { scan } = require('../src/scanner');

program
  .name('routeradar')
  .description('Zero-config Express.js API documentation viewer')
  .version(version)
  .argument('[path]', 'Path to the Express project to scan', '.')
  .option('-p, --port <number>', 'Port to serve the UI on', '4000')
  .option('-w, --watch', 'Watch for file changes and live reload')
  .option('--export <file>', 'Export routes as OpenAPI 3.0 JSON and exit')
  .option('--no-open', 'Do not automatically open the browser')
  .option('--verbose', 'Show detailed scan output')
  .action(async (targetPath, options) => {
    const resolved = path.resolve(process.cwd(), targetPath);

    console.log(`routeradar v${version}`);
    console.log(`Scanning: ${resolved}\n`);

    const files = await scan(resolved, { verbose: options.verbose });

    console.log(`Found ${files.length} file(s) — parser coming in M2`);
  });

program.parse();
