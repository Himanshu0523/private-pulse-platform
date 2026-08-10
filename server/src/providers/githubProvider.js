const axios = require('axios');

const fetchMetadata = async (url) => {
  const repoPath = url.replace('https://github.com/', '').replace(/\/$/, '');
  const apiUrl = `https://api.github.com/repos/${repoPath}`;
  const { data } = await axios.get(apiUrl, {
    headers: { 'User-Agent': 'PulsePreview' },
    timeout: 5000,
  });

  return {
    title: data.full_name,
    description: data.description || '',
    image: data.owner?.avatar_url || '',
    extraData: {
      stars: data.stargazers_count,
      forks: data.forks_count,
      language: data.language,
      openIssues: data.open_issues_count,
      owner: data.owner?.login,
      provider: 'GitHub',
    },
  };
};

module.exports = { fetchMetadata };