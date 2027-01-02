'use strict';
// Rebuild only the cache key of the published manifest. Keep the released worker logic.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const root = path.join(__dirname, '..', 'engineering-tools');
const worker = path.join(root, 'sw.js');
const source = fs.readFileSync(worker, 'utf8');
const files = JSON.parse(source.match(/const files=(\[[^;]*\])\.map/)[1]);
const hash = createHash('sha256');
for (const file of files) {
  // All current entries are text. Ignore checkout-specific line endings.
  hash.update(fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n'));
}
const key = hash.digest('hex').slice(0, 16);
const old = source.match(/const name=prefix\+'([a-f0-9]{16})';/)[1];
if (key !== old) {
  if (!process.argv.includes('--write')) throw Error('Cache is stale. Run node tools/engineering_cache.cjs --write');
  fs.writeFileSync(worker, source.replace(old, key));
}
console.log('Cache', key, files.length, 'assets and pages');
