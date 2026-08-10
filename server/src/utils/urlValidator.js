const dns = require('dns');
const { promisify } = require('util');
const resolve4 = promisify(dns.resolve4);
const net = require('net');

// SSRF protection: block private/reserved IP ranges
const BLOCKED_IP_PATTERNS = [
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
  /^192\.168\./,
  /^0\./,
  /^100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])\./, // 100.64.0.0/10
  /^169\.254\./,
  /^::1$/,
  /^fc00:/,
  /^fe80:/,
];

const BLOCKED_PROTOCOLS = ['file:', 'ftp:', 'javascript:', 'data:'];

const validateUrl = async (urlString) => {
  let url;
  try {
    url = new URL(urlString);
  } catch (e) {
    throw new Error('Invalid URL');
  }

  if (BLOCKED_PROTOCOLS.includes(url.protocol)) {
    throw new Error('Blocked protocol');
  }

  // Only allow HTTP(S)
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Only HTTP(S) allowed');
  }

  // Resolve hostname and check IP
  const hostname = url.hostname;
  if (net.isIP(hostname)) {
    if (isBlockedIp(hostname)) throw new Error('Blocked IP address');
  } else {
    try {
      const addresses = await resolve4(hostname);
      for (const addr of addresses) {
        if (isBlockedIp(addr)) throw new Error('IP resolves to blocked address');
      }
    } catch (err) {
      throw new Error('DNS resolution failed');
    }
  }
  return url;
};

const isBlockedIp = (ip) => BLOCKED_IP_PATTERNS.some(pattern => pattern.test(ip));

const isValidContentType = (contentType) => {
  if (!contentType) return false;
  return /^(text\/html|application\/xhtml\+xml|text\/plain)/.test(contentType);
};

module.exports = { validateUrl, isValidContentType };