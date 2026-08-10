const { fetchMetascraper } = require('../utils/metascraper');

const fetchMetadata = async (url) => {
  const meta = await fetchMetascraper(url);
  return {
    title: meta.title || 'YouTube Video',
    description: meta.description || '',
    image: meta.image || '',
    extraData: {
      siteName: 'YouTube',
      favicon: meta.favicon,
      canonical: meta.canonical || url,
      provider: 'YouTube',
    },
  };
};

module.exports = { fetchMetadata };