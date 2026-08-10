const fs = require('fs');
const path = require('path');

const targetFile = path.join(__dirname, 'node_modules', 'mediasoup', 'npm-scripts.mjs');

if (fs.existsSync(targetFile)) {
  let content = fs.readFileSync(targetFile, 'utf8');

  // Fix 1: Handle syntax compatibility for json import in Node 20.0
  if (content.includes("with { type: 'json' }")) {
    content = content.replace("with { type: 'json' }", "assert { type: 'json' }");
  }

  // Fix 2: Force downloadPrebuiltWorker() to resolve(true) unconditionally when binary is fetched
  content = content.replace(
    "logInfo(\n\t\t\t\t\t'downloadPrebuiltWorker() | checking fetched mediasoup-worker prebuilt binary in current host'\n\t\t\t\t);",
    "logInfo('downloadPrebuiltWorker() | skipping validation check and using prebuilt binary'); resolve(true); return;"
  );

  fs.writeFileSync(targetFile, content, 'utf8');
  console.log('[Fix] Patched mediasoup/npm-scripts.mjs to force use downloaded prebuilt binary');
}
