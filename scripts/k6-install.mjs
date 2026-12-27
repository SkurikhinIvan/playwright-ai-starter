/**
 * npm run load:install
 *
 * Downloads Grafana k6 (the load testing tool) into tools/k6/ inside this project.
 * k6 is one program file; nothing is installed system-wide and no admin rights are needed.
 * The download is checked against the official checksum before it is used.
 *
 * Already have k6 (brew install k6, winget install k6)? Then you don't need this:
 * "npm run load" uses a k6 on your PATH too.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const VERSION = 'v2.4.0';
const DIR = path.join('tools', 'k6');
const isWindows = process.platform === 'win32';
const target = path.join(DIR, isWindows ? 'k6.exe' : 'k6');

const platforms = { darwin: 'macos', linux: 'linux', win32: 'windows' };
const arches = { x64: 'amd64', arm64: 'arm64' };
const platform = platforms[process.platform];
const arch = arches[process.arch];
if (!platform || !arch) {
  console.error(
    `✗ k6 has no download for ${process.platform}/${process.arch}. See https://grafana.com/docs/k6/latest/set-up/install-k6/`,
  );
  process.exit(1);
}
const extension = platform === 'linux' ? 'tar.gz' : 'zip';
const name = `k6-${VERSION}-${platform}-${arch}`;
const base = `https://github.com/grafana/k6/releases/download/${VERSION}`;

if (fs.existsSync(target)) {
  const installed = execFileSync(target, ['version'], { encoding: 'utf8' }).trim();
  if (installed.includes(VERSION)) {
    console.log(`✓ k6 is already installed: ${installed}`);
    process.exit(0);
  }
}

async function download(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

console.log(`Downloading k6 ${VERSION} for ${platform}/${arch}...`);
const [archive, checksums] = await Promise.all([
  download(`${base}/${name}.${extension}`),
  download(`${base}/k6-${VERSION}-checksums.txt`).then((b) => b.toString('utf8')),
]);

const expected = checksums
  .split('\n')
  .find((line) => line.trim().endsWith(`${name}.${extension}`))
  ?.split(/\s+/)[0];
const actual = createHash('sha256').update(archive).digest('hex');
if (!expected || expected !== actual) {
  console.error('✗ The download does not match the official checksum, so it was not used. Try again later.');
  process.exit(1);
}

// tar unpacks .tar.gz everywhere, and .zip on macOS and Windows 10+ (both ship bsdtar).
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'k6-'));
const archivePath = path.join(temp, `${name}.${extension}`);
fs.writeFileSync(archivePath, archive);
execFileSync('tar', ['-xf', archivePath, '-C', temp]);
fs.mkdirSync(DIR, { recursive: true });
fs.copyFileSync(path.join(temp, name, isWindows ? 'k6.exe' : 'k6'), target);
if (!isWindows) fs.chmodSync(target, 0o755);
fs.rmSync(temp, { recursive: true, force: true });

console.log(`✓ Installed ${execFileSync(target, ['version'], { encoding: 'utf8' }).trim()}`);
console.log('  Try it: npm run load -- smoke');
