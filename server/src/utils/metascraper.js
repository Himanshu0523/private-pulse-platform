const metascraper = require('metascraper')([
  require('metascraper-title')(),
  require('metascraper-description')(),
  require('metascraper-image')(),
  require('metascraper-logo-favicon')(),
  require('metascraper-author')(),
  require('metascraper-publisher')(),
  require('metascraper-url')(),
]);
const axios = require('axios');

const fetchMetascraper = async (url) => {
  const { data: html, headers } = await axios.get(url, {
    timeout: 5000,
    maxRedirects: 5,
    headers: { 'User-Agent': 'PulsePreview/1.0' },
  });

  const metadata = await metascraper({ html, url });
  return {
    title: metadata.title || '',
    description: metadata.description || '',
    image: metadata.image || '',
    favicon: metadata.logo || '',
    siteName: metadata.publisher || '',
    canonical: metadata.url || url,
  };
};

module.exports = { fetchMetascraper };