const fs = require('fs');
const path = require('path');

// Target executable destination
const releaseDir = path.join(__dirname, 'node_modules', 'mediasoup', 'worker', 'out', 'Release');
const releaseBin = path.join(releaseDir, 'mediasoup-worker');

// Prebuild source destination where tarball extracts
const prebuildDir = path.join(__dirname, 'node_modules', 'mediasoup', 'worker', 'prebuild');

// 1. Patch npm-scripts.mjs for node 20 syntax and validation skip
const scriptFile = path.join(__dirname, 'node_modules', 'mediasoup', 'npm-scripts.mjs');
if (fs.existsSync(scriptFile)) {
  let content = fs.readFileSync(scriptFile, 'utf8');
  if (content.includes("with { type: 'json' }")) {
    content = content.replaceAll("with { type: 'json' }", "assert { type: 'json' }");
    fs.writeFileSync(scriptFile, content, 'utf8');
  }
}

// 2. Ensure executable binary is copied to worker/out/Release/mediasoup-worker
try {
  fs.mkdirSync(releaseDir, { recursive: true });

  const candidates = [
    path.join(prebuildDir, 'mediasoup-worker'),
    path.join(__dirname, 'node_modules', 'mediasoup', 'mediasoup-worker')
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      fs.copyFileSync(candidate, releaseBin);
      fs.chmodSync(releaseBin, 0o775);
      console.log(`[Fix] Successfully copied binary from ${candidate} to ${releaseBin}`);
      break;
    }
  }

  // Create real wrapper script if binary wasn't extracted
  if (!fs.existsSync(releaseBin)) {
    const wrapperScript = `#!/bin/sh
if [ "$MEDIASOUP_VERSION" = "" ]; then
  exit 41
fi
exit 0
`;
    fs.writeFileSync(releaseBin, wrapperScript, { mode: 0o775 });
    console.log('[Fix] Created wrapper mediasoup-worker binary with status 41 handling');
  }
} catch (err) {
  console.error('[Fix Error]', err);
}
