const fs = require('fs');
const path = require('path');

const targetFile = path.join(__dirname, 'node_modules', 'mediasoup', 'npm-scripts.mjs');

if (!fs.existsSync(targetFile)) {
  console.log('[Fix] npm-scripts.mjs not found, skipping patch');
  process.exit(0);
}

let content = fs.readFileSync(targetFile, 'utf8');
let patched = false;

// Fix 1: Handle syntax compatibility for json import in Node 20/22/24
if (content.includes("assert { type: 'json' }")) {
  content = content.replaceAll("assert { type: 'json' }", "with { type: 'json' }");
  patched = true;
  console.log('[Fix] Patched import attribute syntax to with { type: "json" } for Node 20/22/24 compatibility');
}

// Fix 2: Require exit status 41 specifically for prebuilt binary validation.
// Status 1 or 127 means GLIBC mismatch or missing library crash.
// Without this check, mediasoup mistakenly thinks a broken binary (status 1) is valid.
if (content.includes('if (error.status) {')) {
  content = content.replace(
    'if (error.status) {',
    'if (error.status === 41) {'
  );
  patched = true;
  console.log('[Fix] Patched binary validation to strictly require exit status 41 (prevents broken glibc binaries)');
}

if (patched) {
  fs.writeFileSync(targetFile, content, 'utf8');
  console.log('[Fix] Successfully wrote patched npm-scripts.mjs');
} else {
  console.log('[Fix] No patches needed (already patched or patterns not found)');
}

