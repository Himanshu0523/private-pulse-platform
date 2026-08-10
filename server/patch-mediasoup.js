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
    path.join(__dirname, 'node_modules', 'mediasoup', 'mediasoup-worker'),
    path.join(__dirname, 'node_modules', 'mediasoup', 'worker', 'mediasoup-worker')
  ];

  let found = false;
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      fs.copyFileSync(candidate, releaseBin);
      fs.chmodSync(releaseBin, 0o775);
      console.log(`[Fix] Successfully copied binary from ${candidate} to ${releaseBin}`);
      found = true;
      break;
    }
  }

  if (!found) {
    console.log('[Fix] Real binary not found in candidates list; checking prebuild dir...');
    if (fs.existsSync(prebuildDir)) {
      const files = fs.readdirSync(prebuildDir);
      console.log('[Fix] Files in prebuild dir:', files);
    }
  }
} catch (err) {
  console.error('[Fix Error]', err);
}
