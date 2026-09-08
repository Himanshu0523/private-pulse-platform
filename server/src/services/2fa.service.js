const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const crypto = require('crypto');

class TwoFactorService {
  /**
   * Generates a new 2FA TOTP secret.
   * @param {Object} options
   * @param {string} options.email - User email for labeling in authenticator app
   * @param {string} [options.serviceName='Pulse'] - Issuer name
   * @returns {{ ascii: string, hex: string, base32: string, otpauth_url: string }}
   */
  generateSecret({ email, serviceName = 'Pulse' }) {
    if (!email) throw new Error('Email is required to generate 2FA secret');

    const secret = speakeasy.generateSecret({
      length: 20,
      name: `${serviceName} (${email})`,
      issuer: serviceName,
    });

    return {
      ascii: secret.ascii,
      hex: secret.hex,
      base32: secret.base32,
      otpauth_url: secret.otpauth_url,
    };
  }

  /**
   * Generates a base64 QR Code image data URL for authenticator setup.
   * @param {string} otpauthUrl
   * @returns {Promise<string>} Data URL string (e.g. data:image/png;base64,...)
   */
  async generateQRCodeDataURL(otpauthUrl) {
    if (!otpauthUrl) throw new Error('otpauthUrl is required to generate QR code');
    return await QRCode.toDataURL(otpauthUrl, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 250,
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    });
  }

  /**
   * Verifies a 6-digit TOTP token against a base32 secret.
   * Allows a 30-second window drift (window = 1).
   * @param {Object} options
   * @param {string} options.secret - Base32 encoded secret
   * @param {string|number} options.token - 6-digit token from user
   * @param {number} [options.window=1] - Time window drift (1 = ±30 seconds)
   * @returns {boolean}
   */
  verifyToken({ secret, token, window = 1 }) {
    if (!secret || !token) return false;

    const sanitizedToken = String(token).replace(/\s+/g, '').trim();

    return speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token: sanitizedToken,
      window,
    });
  }

  /**
   * Generates a current TOTP token (primarily for automated testing).
   * @param {string} secret - Base32 secret
   * @returns {string}
   */
  generateToken(secret) {
    return speakeasy.totp({
      secret,
      encoding: 'base32',
    });
  }

  /**
   * Generates a set of single-use backup recovery codes.
   * Format: XXXX-XXXX (8 uppercase alphanumeric characters)
   * @param {number} [count=10]
   * @returns {string[]} Array of plain-text backup codes
   */
  generateBackupCodes(count = 10) {
    const codes = [];
    for (let i = 0; i < count; i++) {
      const raw = crypto.randomBytes(4).toString('hex').toUpperCase();
      const formatted = `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
      codes.push(formatted);
    }
    return codes;
  }

  /**
   * Hashes a backup recovery code for secure database persistence.
   * @param {string} code
   * @returns {string}
   */
  hashBackupCode(code) {
    const normalized = String(code).replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    return crypto.createHash('sha256').update(normalized).digest('hex');
  }

  /**
   * Verifies a backup code against an array of hashed backup codes.
   * If valid, returns the remaining list of hashed codes with the used code consumed.
   * @param {string} plainCode
   * @param {string[]} hashedCodes
   * @returns {{ valid: boolean, remainingCodes: string[] }}
   */
  verifyBackupCode(plainCode, hashedCodes = []) {
    if (!plainCode || !Array.isArray(hashedCodes) || hashedCodes.length === 0) {
      return { valid: false, remainingCodes: hashedCodes };
    }

    const hashedInput = this.hashBackupCode(plainCode);
    const index = hashedCodes.findIndex((code) => code === hashedInput);

    if (index === -1) {
      return { valid: false, remainingCodes: hashedCodes };
    }

    // Consume the single-use backup code
    const remainingCodes = [...hashedCodes];
    remainingCodes.splice(index, 1);

    return { valid: true, remainingCodes };
  }
}

module.exports = new TwoFactorService();
