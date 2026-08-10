const { fetchMetascraper } = require('../utils/metascraper');

const fetchMetadata = async (url) => {
  const meta = await fetchMetascraper(url);
  return {
    title: meta.title,
    description: meta.description,
    image: meta.image,
    extraData: {
      siteName: meta.siteName,
      favicon: meta.favicon,
      canonical: meta.canonical,
    },
  };
};

module.exports = { fetchMetadata };