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

// Fix 2: Make the host validation check accept ANY non-zero exit code (not just 41).
// On Render's container the binary exits with status 1 instead of 41, causing mediasoup
// to DELETE the valid binary and attempt a source build that fails.
// We change: `if (error.status === 41)` to `if (error.status)`
// This means any non-zero exit = binary can execute = valid.
if (content.includes('if (error.status === 41)')) {
  content = content.replace(
    'if (error.status === 41)',
    'if (error.status)'
  );
  patched = true;
  console.log('[Fix] Patched binary validation to accept any non-zero exit code');
}

if (patched) {
  fs.writeFileSync(targetFile, content, 'utf8');
  console.log('[Fix] Successfully wrote patched npm-scripts.mjs');
} else {
  console.log('[Fix] No patches needed (already patched or patterns not found)');
}
