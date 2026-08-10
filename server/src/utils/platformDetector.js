const detectPlatform = (url) => {
  const hostname = new URL(url).hostname.toLowerCase();
  if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) return 'youtube';
  if (hostname.includes('github.com')) return 'github';
  if (hostname.includes('figma.com')) return 'figma';
  if (hostname.includes('atlassian.net') || hostname.includes('jira.com')) return 'jira';
  return 'generic';
};

module.exports = { detectPlatform };