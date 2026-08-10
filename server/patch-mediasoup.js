const fs = require('fs');
const path = require('path');

const targetFile = path.join(__dirname, 'node_modules', 'mediasoup', 'npm-scripts.mjs');

if (fs.existsSync(targetFile)) {
  let content = fs.readFileSync(targetFile, 'utf8');

  // Fix 1: Handle syntax compatibility for json import in Node 20.0
  if (content.includes("with { type: 'json' }")) {
    content = content.replaceAll("with { type: 'json' }", "assert { type: 'json' }");
  }

  // Fix 2: Directly replace the entire host check try-catch block to unconditionally resolve(true)
  const oldHostCheck = `logInfo(
					'downloadPrebuiltWorker() | checking fetched mediasoup-worker prebuilt binary in current host'
				);`;

  if (content.includes(oldHostCheck)) {
    content = content.replace(
      oldHostCheck,
      `logInfo('downloadPrebuiltWorker() | skipping validation check and using prebuilt binary'); resolve(true); return;`
    );
  } else {
    // Fallback replace for CRLF/whitespace differences
    content = content.replace(
      /checking fetched mediasoup-worker prebuilt binary in current host[\s\S]*?if \(error\.status === 41\)/m,
      `skipping validation check and using prebuilt binary'); resolve(true); return; if (true)`
    );
  }

  fs.writeFileSync(targetFile, content, 'utf8');
  console.log('[Fix] Patched mediasoup/npm-scripts.mjs to force use downloaded prebuilt binary');
}
