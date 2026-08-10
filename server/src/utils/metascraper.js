const cheerio = require('cheerio');
const axios = require('axios');

const fetchMetascraper = async (url) => {
  const { data: html } = await axios.get(url, {
    timeout: 5000,
    maxRedirects: 5,
    headers: { 'User-Agent': 'PulsePreview/1.0' },
  });

  const $ = cheerio.load(html);
  const title = $('meta[property="og:title"]').attr('content') || $('title').text() || '';
  const description = $('meta[property="og:description"]').attr('content') || $('meta[name="description"]').attr('content') || '';
  const image = $('meta[property="og:image"]').attr('content') || $('meta[name="twitter:image"]').attr('content') || '';
  const favicon = $('link[rel="icon"]').attr('href') || $('link[rel="shortcut icon"]').attr('href') || '';
  const siteName = $('meta[property="og:site_name"]').attr('content') || '';

  return {
    title,
    description,
    image,
    favicon,
    siteName,
    canonical: url,
  };
};

module.exports = { fetchMetascraper };