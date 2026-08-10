const { URL } = require('url');

const normalizeUrl = (rawUrl) => {
  try {
    let url = new URL(rawUrl);
    // Lowercase hostname & remove default ports
    url.hostname = url.hostname.toLowerCase();
    if ((url.protocol === 'http:' && url.port === '80') ||
        (url.protocol === 'https:' && url.port === '443')) {
      url.port = '';
    }
    // Remove common tracking query parameters
    const trackingParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid'];
    trackingParams.forEach(p => url.searchParams.delete(p));
    // Sort query params for consistency
    url.searchParams.sort();
    // Remove trailing slash for pathname (except root)
    if (url.pathname !== '/' && url.pathname.endsWith('/')) {
      url.pathname = url.pathname.slice(0, -1);
    }
    return url.toString();
  } catch (e) {
    return null;
  }
};

module.exports = { normalizeUrl };