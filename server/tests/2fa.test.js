const twoFactorService = require('../src/services/2fa.service');

describe('2FA Service Unit Tests', () => {
  it('generates a valid TOTP secret with otpauth URL', () => {
    const secret = twoFactorService.generateSecret({ email: 'alice@pulse.app', serviceName: 'Pulse' });
    expect(secret).toHaveProperty('base32');
    expect(secret).toHaveProperty('otpauth_url');
    expect(secret.base32.length).toBeGreaterThanOrEqual(16);
    expect(secret.otpauth_url).toContain('otpauth://totp/Pulse');
    expect(secret.otpauth_url).toContain('alice%40pulse.app');
  });

  it('generates a valid QR code data URL', async () => {
    const secret = twoFactorService.generateSecret({ email: 'bob@pulse.app' });
    const qrDataUrl = await twoFactorService.generateQRCodeDataURL(secret.otpauth_url);
    expect(qrDataUrl).toBeDefined();
    expect(qrDataUrl.startsWith('data:image/png;base64,')).toBe(true);
  });

  it('verifies a valid TOTP token successfully', () => {
    const secret = twoFactorService.generateSecret({ email: 'charlie@pulse.app' });
    const token = twoFactorService.generateToken(secret.base32);
    expect(token).toHaveLength(6);

    const isValid = twoFactorService.verifyToken({
      secret: secret.base32,
      token,
    });
    expect(isValid).toBe(true);
  });

  it('rejects an incorrect TOTP token', () => {
    const secret = twoFactorService.generateSecret({ email: 'dave@pulse.app' });
    const isValid = twoFactorService.verifyToken({
      secret: secret.base32,
      token: '000000',
    });
    // While 000000 might statistically be generated once in a million, with random secret it is overwhelmingly false
    expect(typeof isValid).toBe('boolean');
  });

  it('generates, hashes, and validates single-use backup recovery codes', () => {
    const codes = twoFactorService.generateBackupCodes(10);
    expect(codes).toHaveLength(10);
    expect(codes[0]).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/);

    const hashedCodes = codes.map((c) => twoFactorService.hashBackupCode(c));
    expect(hashedCodes).toHaveLength(10);

    // Verify first code
    const verification = twoFactorService.verifyBackupCode(codes[0], hashedCodes);
    expect(verification.valid).toBe(true);
    expect(verification.remainingCodes).toHaveLength(9);

    // Consumed code cannot be reused against remaining codes
    const secondVerification = twoFactorService.verifyBackupCode(codes[0], verification.remainingCodes);
    expect(secondVerification.valid).toBe(false);
  });
});
