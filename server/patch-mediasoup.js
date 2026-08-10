const fs = require('fs');
const path = require('path');

const targetFile = path.join(__dirname, 'node_modules', 'mediasoup', 'npm-scripts.mjs');

if (fs.existsSync(targetFile)) {
  let content = fs.readFileSync(targetFile, 'utf8');
  if (content.includes('with { type: \'json\' }')) {
    content = content.replace("with { type: 'json' }", "assert { type: 'json' }");
    fs.writeFileSync(targetFile, content, 'utf8');
    console.log('[Fix] Patched mediasoup/npm-scripts.mjs for Node 20.0 compatibility');
  }
}
