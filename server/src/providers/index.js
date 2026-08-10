const { detectPlatform } = require('../utils/platformDetector');
const youtubeProvider = require('./youtubeProvider');
const githubProvider = require('./githubProvider');
const figmaProvider = require('./figmaProvider');
const jiraProvider = require('./jiraProvider');
const genericProvider = require('./genericProvider');

const providers = {
  youtube: youtubeProvider,
  github: githubProvider,
  figma: figmaProvider,
  jira: jiraProvider,
  generic: genericProvider,
};

const fetchProviderMetadata = async (url) => {
  const platform = detectPlatform(url);
  const provider = providers[platform] || providers.generic;
  return await provider.fetchMetadata(url);
};

module.exports = { fetchProviderMetadata };