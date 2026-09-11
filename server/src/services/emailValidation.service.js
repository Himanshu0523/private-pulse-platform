const sanitizeHtml = require('sanitize-html');

/**
 * EmailValidationService — validates inbound emails through a multi-step pipeline:
 *   1. SPF check (from SendGrid parsed header)
 *   2. DKIM check (from SendGrid parsed header)
 *   3. Spam score threshold
 *   4. Email body size check
 *   5. Sender domain policy (delegated to emailBridge.service)
 *   6. HTML content sanitization
 */
class EmailValidationService {
  /**
   * Run the full validation pipeline on a parsed inbound email.
   * @param {Object} parsedEmail - Parsed email fields from SendGrid inbound parse
   * @param {Object} channelPolicy - The channel's email policy configuration
   * @returns {{ isValid: boolean, rejectionReasons: string[], sanitizedHtml: string, sanitizedText: string, spfResult: string, dkimResult: string }}
   */
  validateInboundEmail(parsedEmail, channelPolicy = {}) {
    const rejectionReasons = [];

    // 1. SPF Check
    const spfResult = this.checkSPF(parsedEmail.SPF || parsedEmail.spf || '');
    if (spfResult === 'fail') {
      rejectionReasons.push('SPF verification failed');
    }

    // 2. DKIM Check
    const dkimResult = this.checkDKIM(parsedEmail.dkim || '');
    // DKIM "none" is tolerable (not all senders configure DKIM), but explicit fail is not
    if (dkimResult === 'fail') {
      rejectionReasons.push('DKIM verification failed');
    }

    // 3. Spam Score
    const spamScore = parseFloat(parsedEmail.spam_score || parsedEmail.spamScore || '0');
    const spamThreshold = channelPolicy.spamScoreThreshold || 5.0;
    if (spamScore >= spamThreshold) {
      rejectionReasons.push(`Spam score ${spamScore} exceeds threshold ${spamThreshold}`);
    }

    // 4. Size Check
    const bodySize = Buffer.byteLength(parsedEmail.html || parsedEmail.text || '', 'utf-8');
    const maxSize = channelPolicy.maxEmailSizeBytes || 10 * 1024 * 1024;
    if (bodySize > maxSize) {
      rejectionReasons.push(`Email body size ${bodySize} bytes exceeds max ${maxSize} bytes`);
    }

    // 5. Sanitize HTML content
    const sanitizedHtml = this.sanitizeContent(parsedEmail.html || '');
    const sanitizedText = this.extractPlainText(parsedEmail.text || parsedEmail.html || '');

    return {
      isValid: rejectionReasons.length === 0,
      rejectionReasons,
      sanitizedHtml,
      sanitizedText,
      spfResult,
      dkimResult,
      spamScore,
    };
  }

  /**
   * Parse SPF result from SendGrid header value.
   * SendGrid sends SPF as a string like "pass" or "{ ... pass ... }"
   * @param {string} spfHeader
   * @returns {'pass'|'fail'|'softfail'|'none'}
   */
  checkSPF(spfHeader) {
    if (!spfHeader) return 'none';
    const lower = spfHeader.toLowerCase();
    if (lower.includes('pass')) return 'pass';
    if (lower.includes('fail') && !lower.includes('softfail')) return 'fail';
    if (lower.includes('softfail')) return 'softfail';
    return 'none';
  }

  /**
   * Parse DKIM result from SendGrid header value.
   * SendGrid sends DKIM verification results as a JSON-like string.
   * @param {string} dkimHeader
   * @returns {'pass'|'fail'|'none'}
   */
  checkDKIM(dkimHeader) {
    if (!dkimHeader) return 'none';
    const lower = dkimHeader.toLowerCase();
    if (lower.includes('pass')) return 'pass';
    if (lower.includes('fail')) return 'fail';
    return 'none';
  }

  /**
   * Sanitize HTML email content — strip scripts, iframes, event handlers, forms.
   * @param {string} html
   * @returns {string}
   */
  sanitizeContent(html) {
    if (!html) return '';
    return sanitizeHtml(html, {
      allowedTags: sanitizeHtml.defaults.allowedTags.concat([
        'img', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'table', 'thead', 'tbody', 'tr', 'th', 'td',
        'span', 'div', 'br', 'hr', 'center',
      ]),
      allowedAttributes: {
        ...sanitizeHtml.defaults.allowedAttributes,
        img: ['src', 'alt', 'width', 'height', 'style'],
        a: ['href', 'target', 'rel'],
        td: ['style', 'align', 'valign', 'colspan', 'rowspan'],
        th: ['style', 'align', 'valign', 'colspan', 'rowspan'],
        table: ['style', 'cellpadding', 'cellspacing', 'border', 'width'],
        div: ['style', 'align'],
        span: ['style'],
        '*': ['class'],
      },
      // Strip dangerous schemes
      allowedSchemes: ['http', 'https', 'mailto', 'data'],
      allowedSchemesByTag: {
        img: ['http', 'https', 'data'],
        a: ['http', 'https', 'mailto'],
      },
      // Remove event handlers, scripts, etc.
      disallowedTagsMode: 'discard',
      // Don't allow style tags (inline styles are OK)
      allowedTags: sanitizeHtml.defaults.allowedTags.concat([
        'img', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'table', 'thead', 'tbody', 'tr', 'th', 'td',
        'span', 'div', 'br', 'hr', 'center',
      ]).filter(tag => tag !== 'style'),
    });
  }

  /**
   * Extract plain text from email body.
   * If only HTML is available, strip tags for a plain-text preview.
   * @param {string} text
   * @returns {string}
   */
  extractPlainText(text) {
    if (!text) return '';
    // Strip HTML tags for plain text
    return text
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/\s+/g, ' ')
      .trim();
  }
}

module.exports = new EmailValidationService();
