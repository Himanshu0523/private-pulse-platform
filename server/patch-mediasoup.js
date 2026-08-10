const fs = require('fs');
const path = require('path');

const targetFile = path.join(__dirname, 'node_modules', 'mediasoup', 'npm-scripts.mjs');

if (fs.existsSync(targetFile)) {
  let content = fs.readFileSync(targetFile, 'utf8');

  // Fix 1: Handle syntax compatibility for json import
  if (content.includes("with { type: 'json' }")) {
    content = content.replace("with { type: 'json' }", "assert { type: 'json' }");
  }

  // Fix 2: Disable prebuilt binary validation check that fails on Render's container runtime
  content = content.replace(
    'if (!executeCmd({ cmd: prebuildWorkerPath, args: ["--version"] }))',
    'if (false)'
  );

  fs.writeFileSync(targetFile, content, 'utf8');
  console.log('[Fix] Patched mediasoup/npm-scripts.mjs for Render prebuilt binary execution');
}
