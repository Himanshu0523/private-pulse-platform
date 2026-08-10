const { fetchMetascraper } = require('../utils/metascraper');

const fetchMetadata = async (url) => {
  try {
    const meta = await fetchMetascraper(url);
    return {
      title: meta.title || 'Figma Design File',
      description: meta.description || 'Figma design asset',
      image: meta.image || '',
      extraData: {
        siteName: 'Figma',
        favicon: 'https://static.figma.com/app/icon/1/favicon.ico',
        canonical: meta.canonical || url,
        provider: 'Figma',
        type: 'Design',
      },
    };
  } catch (err) {
    return {
      title: 'Figma File',
      description: url,
      image: '',
      extraData: {
        siteName: 'Figma',
        favicon: 'https://static.figma.com/app/icon/1/favicon.ico',
        provider: 'Figma',
      },
    };
  }
};

module.exports = { fetchMetadata };
