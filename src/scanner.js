'use strict';

const fs = require('fs');
const path = require('path');

const IGNORED_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'coverage']);
const VALID_EXTENSIONS = new Set(['.js', '.mjs', '.cjs', '.ts']);

module.exports = { scan };

/**
 * @param {string} rootDir
 * @param {{ verbose?: boolean }} options
 * @returns {Promise<string[]>} Absolute paths of JS/TS files to parse
 */
async function scan(rootDir, options = {}) {
  const files = [];
  walk(rootDir, files, options.verbose);

  if (options.verbose) {
    console.log(`[scanner] Found ${files.length} file(s) to parse`);
  }

  return files;
}

/**
 * @param {string} dir
 * @param {string[]} results
 * @param {boolean} verbose
 */
function walk(dir, results, verbose) {
  let entries;

  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (err) {
    if (verbose) console.warn(`[scanner] Cannot read directory: ${dir} — ${err.message}`);
    return;
  }

  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      walk(path.join(dir, entry.name), results, verbose);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name);
      if (!VALID_EXTENSIONS.has(ext)) continue;
      if (!isTextFile(path.join(dir, entry.name))) continue;
      results.push(path.join(dir, entry.name));
    }
  }
}

/**
 * Checks the first 512 bytes for null bytes — a reliable binary file indicator.
 * @param {string} filePath
 * @returns {boolean}
 */
function isTextFile(filePath) {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(512);
    const bytesRead = fs.readSync(fd, buf, 0, 512, 0);
    fs.closeSync(fd);
    return !buf.slice(0, bytesRead).includes(0x00);
  } catch {
    return false;
  }
}
