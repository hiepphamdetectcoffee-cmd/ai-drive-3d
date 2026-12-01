#!/usr/bin/env node
// Downloads the full Vietnam map archive (~0.9 GB, not stored in git) from the GitHub Release named in
// public/maps/vietnam.manifest.json, verifies its size and SHA-256, and places it in public/maps/.
// Usage: npm run map:fetch
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const manifest = JSON.parse(readFileSync('public/maps/vietnam.manifest.json', 'utf8'));
const target = `public/maps/${manifest.archive}`;
const partial = `${target}.part`;

const sha256Of = async (path) => {
  const hash = createHash('sha256');
  await pipeline(createReadStream(path), hash);
  return hash.digest('hex');
};

if (existsSync(target) && statSync(target).size === manifest.bytes) {
  if (await sha256Of(target) === manifest.sha256) {
    console.log(`${target} is present and verified.`);
    process.exit(0);
  }
  console.log(`${target} has the wrong checksum; downloading again.`);
}

console.log(`Downloading ${manifest.url} (${(manifest.bytes / 1e6).toFixed(0)} MB)…`);
const response = await fetch(manifest.url, { redirect: 'follow' });
if (!response.ok || !response.body) throw new Error(`Download failed: HTTP ${response.status}`);
const hash = createHash('sha256');
let received = 0;
let reported = 0;
const source = Readable.fromWeb(response.body);
source.on('data', (chunk) => {
  hash.update(chunk);
  received += chunk.length;
  if (received - reported >= 100e6) {
    reported = received;
    console.log(`  ${(received / 1e6).toFixed(0)} / ${(manifest.bytes / 1e6).toFixed(0)} MB`);
  }
});
await pipeline(source, createWriteStream(partial));
const digest = hash.digest('hex');
if (received !== manifest.bytes || digest !== manifest.sha256) {
  rmSync(partial, { force: true });
  throw new Error(`Verification failed: got ${received} bytes, sha256 ${digest}; expected ${manifest.bytes}, ${manifest.sha256}`);
}
renameSync(partial, target);
console.log(`Verified and saved ${target}.`);
