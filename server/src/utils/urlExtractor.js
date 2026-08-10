const URL_REGEX = /(https?:\/\/[^\s]+)/gi;

const extractUrls = (text) => {
  const urls = text.match(URL_REGEX) || [];
  return [...new Set(urls)];
};

module.exports = { extractUrls };