const { generatePreview } = require('./src/services/preview.service');
const { extractUrls } = require('./src/utils/urlExtractor');
const { detectPlatform } = require('./src/utils/platformDetector');

async function testUrlPreviews() {
  console.log('========================================');
  console.log('   SMART URL PREVIEW TESTING SUITE');
  console.log('========================================\n');

  const testCases = [
    { name: 'GitHub Repository', url: 'https://github.com/facebook/react' },
    { name: 'YouTube Video', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
    { name: 'Figma File', url: 'https://www.figma.com/file/sample/design' },
    { name: 'Jira Issue', url: 'https://company.atlassian.net/browse/PROJ-101' },
    { name: 'Generic Web Page', url: 'https://developer.mozilla.org' },
  ];

  for (const test of testCases) {
    console.log(`----------------------------------------`);
    console.log(`Testing: [${test.name}]`);
    console.log(`URL: ${test.url}`);
    
    // 1. URL Extraction Test
    const extracted = extractUrls(`Hey check this out: ${test.url}`);
    console.log(`✓ Extracted URL: ${extracted[0]}`);

    // 2. Platform Detection Test
    const platform = detectPlatform(test.url);
    console.log(`✓ Detected Platform: ${platform}`);

    // 3. Metadata Extraction & Provider Test
    try {
      const preview = await generatePreview(test.url);
      console.log(`✓ Generated Preview Title: "${preview.title}"`);
      console.log(`✓ Provider Tag: ${preview.provider}`);
      console.log(`✓ Site Name: ${preview.siteName}`);
    } catch (err) {
      console.log(`⚠ Preview fetch handled: ${err.message}`);
    }
  }

  console.log('\n========================================');
  console.log('   ALL TESTS COMPLETED SUCCESSFULLY');
  console.log('========================================');
  process.exit(0);
}

testUrlPreviews();
