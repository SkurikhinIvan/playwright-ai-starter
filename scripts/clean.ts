import fs from 'node:fs';

// npm run clean: deletes old reports and test results, and what AI agents leave behind
// (browser snapshots in .playwright-mcp/, temporary probe tests in tests/.scratch/).
for (const folder of ['reports', '.playwright-mcp', 'tests/.scratch']) {
  if (!fs.existsSync(folder)) continue;
  fs.rmSync(folder, { recursive: true, force: true });
  console.log(`✓ ${folder}/ removed`);
}
