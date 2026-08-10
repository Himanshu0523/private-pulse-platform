const fs = require('fs');
const path = require('path');

const targetFile = path.join(__dirname, 'node_modules', 'mediasoup', 'npm-scripts.mjs');

if (fs.existsSync(targetFile)) {
  let content = fs.readFileSync(targetFile, 'utf8');

  // Fix 1: Handle syntax compatibility for json import in Node 20.0
  if (content.includes("with { type: 'json' }")) {
    content = content.replaceAll("with { type: 'json' }", "assert { type: 'json' }");
  }

  // Fix 2: Modify the host validation check in downloadPrebuiltWorker() to skip execSync test
  // and directly extract/copy binary into worker/out/Release/mediasoup-worker
  content = content.replace(
    /if \(!executeCmd\(\{ cmd: prebuildWorkerPath, args: \["--version"\] \}\)\)/,
    'if (false)'
  );

  content = content.replace(
    /if \(error\.status === 41\)/,
    'if (true)'
  );

  fs.writeFileSync(targetFile, content, 'utf8');
  console.log('[Fix] Successfully patched mediasoup/npm-scripts.mjs for container deployment');
}
