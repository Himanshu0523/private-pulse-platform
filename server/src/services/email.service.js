const nodemailer = require('nodemailer');
const https = require('https');

/**
 * Sends an email via Resend HTTP API (no extra package needed).
 */
async function sendViaResend(apiKey, { from, to, subject, html, text }) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({ from, to, subject, html: html || text });
    const options = {
      hostname: 'api.resend.com',
      port: 443,
      path: '/emails',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve({ messageId: JSON.parse(data)?.id || 'resend-ok' });
        } else {
          reject(new Error(`Resend API error ${res.statusCode}: ${data}`));
        }
      });
    });

    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

const isPlaceholder = (val) => {
  if (!val || typeof val !== 'string') return true;
  const s = val.trim().toLowerCase();
  return (
    s.includes('your-email') ||
    s.includes('your-app-password') ||
    s.includes('your_') ||
    s.includes('example.com') ||
    s.includes('yourapp.com') ||
    s === 'apikey' ||
    s === 'your-api-key'
  );
};

class EmailService {
  constructor() {
    this.transporter = null;
    this._initPromise = null; // guards concurrent initialisation races
    this._verified = false;  // true once verify() succeeded
  }

  /**
   * Dynamically resolves the sender address from environment variables.
   */
  getFromAddress() {
    if (process.env.EMAIL_FROM && !isPlaceholder(process.env.EMAIL_FROM)) {
      return process.env.EMAIL_FROM.trim();
    }
    if (process.env.RESEND_API_KEY && !isPlaceholder(process.env.RESEND_API_KEY)) {
      return 'onboarding@resend.dev';
    }
    if (process.env.SMTP_USER && !isPlaceholder(process.env.SMTP_USER)) {
      return `"Pulse Chat" <${process.env.SMTP_USER.trim()}>`;
    }
    return 'onboarding@resend.dev';
  }

  /**
   * Initializes the email transporter based on available environment credentials.
   * Uses a single in-flight promise to prevent duplicate initialisation on concurrent requests.
   */
  async getTransporter(forceRefresh = false) {
    if (this.transporter && !forceRefresh) return this.transporter;
    // Collapse concurrent calls into one init
    if (!forceRefresh && this._initPromise) return this._initPromise;

    this._initPromise = this._init().finally(() => { this._initPromise = null; });
    return this._initPromise;
  }

  async _init() {
    if (process.env.RESEND_API_KEY && !isPlaceholder(process.env.RESEND_API_KEY)) {
      // Resend HTTP API — no SMTP port issues, works on all platforms
      const apiKey = process.env.RESEND_API_KEY;
      const getFrom = () => this.getFromAddress();
      this.transporter = {
        sendMail: async (mailOptions) => {
          const result = await sendViaResend(apiKey, {
            from: mailOptions.from || getFrom(),
            to: mailOptions.to,
            subject: mailOptions.subject,
            html: mailOptions.html,
            text: mailOptions.text,
          });
          return result;
        },
      };
      console.log('✅ Email service: Configured Resend API (HTTP, no SMTP)');

    } else if (process.env.SENDGRID_API_KEY && !isPlaceholder(process.env.SENDGRID_API_KEY)) {
      // SendGrid SMTP Relay — pooled connections
      this.transporter = nodemailer.createTransport({
        pool: true,           // 🔑 reuse connections — avoids TCP+TLS per email
        maxConnections: 5,
        maxMessages: 100,
        host: 'smtp.sendgrid.net',
        port: 587,
        secure: false,
        auth: { user: 'apikey', pass: process.env.SENDGRID_API_KEY },
        connectionTimeout: 10000,
        greetingTimeout: 8000,
        socketTimeout: 15000,
      });
      console.log('✅ Email service: Configured SendGrid SMTP (pooled)');
      await this._verifyTransporter('SendGrid');

    } else if (
      process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      !isPlaceholder(process.env.SMTP_USER) &&
      !isPlaceholder(process.env.SMTP_PASS)
    ) {
      const host = process.env.SMTP_HOST.trim();
      const port = parseInt(process.env.SMTP_PORT || '587', 10);
      const isGmail = host.includes('gmail.com');
      const secure = process.env.SMTP_SECURE !== undefined
        ? process.env.SMTP_SECURE === 'true'
        : port === 465;
      const pass = process.env.SMTP_PASS.replace(/\s+/g, '');
      const user = process.env.SMTP_USER.trim();

      // NOTE: Gmail's `service` shorthand does NOT support connection pooling.
      // Use explicit host/port so `pool:true` is honoured by nodemailer.
      // In cloud environments like Render, port 465 is often blocked, so port 587 (STARTTLS)
      // must be supported dynamically via SMTP_PORT and SMTP_SECURE.
      const gmailConfig = {
        pool: true,           // 🔑 persistent connections — avoids per-email TLS handshake
        maxConnections: 3,    // Gmail allows ~3 concurrent SMTP connections per account
        maxMessages: 50,      // recycle connection after 50 messages to avoid Gmail idle-timeout
        host: 'smtp.gmail.com',
        port,
        secure,
        auth: { user, pass },
        connectionTimeout: 10000,  // 10s — abort if Gmail refuses connection
        greetingTimeout: 8000,     // 8s — abort if EHLO is slow
        socketTimeout: 15000,      // 15s — abort stalled send
        // Force IPv4 DNS resolution: Render and many cloud containers lack IPv6 routing for
        // outbound SMTP. Without this, Node.js prefers IPv6 (ENETUNREACH 2607:f8b0:...:465).
        family: 4,
        tls: { rejectUnauthorized: process.env.NODE_ENV === 'production' },
      };

      const smtpConfig = {
        pool: true,
        maxConnections: 5,
        maxMessages: 100,
        host,
        port,
        secure,
        auth: { user, pass },
        connectionTimeout: 10000,
        greetingTimeout: 8000,
        socketTimeout: 15000,
        family: 4,  // Force IPv4 — avoids ENETUNREACH on IPv6-deficient cloud environments
        tls: { rejectUnauthorized: process.env.NODE_ENV === 'production' },
      };

      this.transporter = nodemailer.createTransport(isGmail ? gmailConfig : smtpConfig);
      const proto = isGmail
        ? `Gmail ${secure ? 'SSL/' + port : 'STARTTLS/' + port} (pooled)`
        : (secure ? `SSL/${port} (pooled)` : `STARTTLS/${port} (pooled)`);
      console.log(`✅ Email service: Configured SMTP via ${isGmail ? 'smtp.gmail.com' : host} [${proto}]`);
      await this._verifyTransporter(isGmail ? 'Gmail' : host);

    } else {
      // Fallback: Console logger for development (zero latency)
      this.transporter = {
        sendMail: async (mailOptions) => {
          console.log('\n📧 [DEVELOPMENT EMAIL DISPATCH] --------------------');
          console.log(`To:      ${mailOptions.to}`);
          console.log(`From:    ${mailOptions.from || this.getFromAddress()}`);
          console.log(`Subject: ${mailOptions.subject}`);
          console.log('--- Body (text) ---');
          console.log(mailOptions.text || '(html only)');
          console.log('---------------------------------------------------\n');
          return {
            messageId: `dev-${Date.now()}@pulse.local`,
            response: '250 Mock Email Accepted (Dev Mode)',
          };
        },
      };
      console.log('ℹ️ Email service: Dev console transport active (no SMTP credentials configured)');
    }

    return this.transporter;
  }

  /**
   * Verifies SMTP connectivity once at startup and warms the connection pool.
   * Logs a warning but does NOT throw — a misconfigured mailer should not crash the server.
   */
  async _verifyTransporter(label = 'SMTP') {
    if (this._verified) return;
    try {
      await this.transporter.verify();
      this._verified = true;
      console.log(`✅ Email service: ${label} connection verified & pool warmed`);
    } catch (err) {
      console.warn(`⚠️ Email service: ${label} verify() failed — emails may not send. Error: ${err.message}`);
      console.warn('   Check SMTP_HOST, SMTP_USER, SMTP_PASS, and Gmail App Password settings.');
    }
  }

  /**
   * Dispatches an email with standardized styling.
   */
  async sendMail({ to, subject, html, text }) {
    try {
      const transporter = await this.getTransporter();
      const mailOptions = {
        from: this.getFromAddress(),
        to,
        subject,
        html,
        text: text || html.replace(/<[^>]*>?/gm, ''),
      };

      const info = await transporter.sendMail(mailOptions);
      return { success: true, messageId: info.messageId };
    } catch (err) {
      console.error('❌ Email Service Error:', err.message);
      if (process.env.NODE_ENV !== 'production') {
        console.log('\n⚠️ [DEV FALLBACK] SMTP failed, logging message to console:');
        console.log(`To:      ${to}`);
        console.log(`Subject: ${subject}`);
        console.log(text || html);
        console.log('---------------------------------------------------\n');
      }
      return { success: false, error: err.message };
    }
  }

  /**
   * Send email address verification link
   */
  async sendVerificationEmail({ to, displayName = 'Pulse User', verificationUrl }) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`\n🔗 [DEV VERIFICATION LINK] For ${to}: ${verificationUrl}\n`);
    }
    const subject = 'Verify your email address — Pulse';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b; background: #ffffff; border: 1px solid #e2e8f0; rounded: 12px;">
        <h2 style="color: #6366f1; margin-bottom: 16px;">Welcome to Pulse!</h2>
        <p>Hi <strong>${displayName}</strong>,</p>
        <p>Please click the button below to verify your email address and activate your account:</p>
        <div style="margin: 28px 0; text-align: center;">
          <a href="${verificationUrl}" style="background-color: #6366f1; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
            Verify Email Address
          </a>
        </div>
        <p style="font-size: 13px; color: #64748b;">If the button above does not work, copy and paste this link into your browser:</p>
        <p style="font-size: 12px; word-break: break-all; color: #6366f1;">${verificationUrl}</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
        <p style="font-size: 12px; color: #94a3b8;">This link will expire in 6 hours. If you did not sign up for Pulse, you can safely ignore this email.</p>
      </div>
    `;

    return this.sendMail({ to, subject, html });
  }

  /**
   * Send security notification when account is locked
   */
  async sendLockoutAlert({ to, displayName = 'Pulse User', remainingMinutes = 15, ipAddress = 'Unknown' }) {
    const subject = 'Security Alert: Account Temporarily Locked — Pulse';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b; background: #ffffff; border: 1px solid #fecaca; border-radius: 12px;">
        <h2 style="color: #ef4444; margin-bottom: 16px;">⚠️ Account Temporarily Locked</h2>
        <p>Hi <strong>${displayName}</strong>,</p>
        <p>Your Pulse account has been temporarily locked for <strong>${remainingMinutes} minutes</strong> due to 5 consecutive failed login attempts.</p>
        <div style="background: #fef2f2; border: 1px solid #fee2e2; padding: 14px; border-radius: 8px; margin: 20px 0; font-size: 13px; color: #991b1b;">
          <p style="margin: 0 0 6px 0;"><strong>Security Details:</strong></p>
          <p style="margin: 0;">IP Address: <code>${ipAddress}</code></p>
          <p style="margin: 4px 0 0 0;">Time: ${new Date().toUTCString()}</p>
        </div>
        <p>If this was you, you can try logging in again once the cooldown period expires.</p>
        <p>If you did not attempt to log in, we strongly recommend changing your password once unlocked.</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
        <p style="font-size: 12px; color: #94a3b8;">Pulse Security Team</p>
      </div>
    `;

    return this.sendMail({ to, subject, html });
  }

  /**
   * Send 2FA Status Change Alert
   */
  async sendSecurityAlert({ to, displayName = 'Pulse User', title, message }) {
    const subject = `Security Notification: ${title} — Pulse`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #6366f1; margin-bottom: 16px;">${title}</h2>
        <p>Hi <strong>${displayName}</strong>,</p>
        <p>${message}</p>
        <p style="font-size: 13px; color: #64748b; margin-top: 20px;">If you did not authorize this action, please contact support immediately.</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
        <p style="font-size: 12px; color: #94a3b8;">Pulse Security Team</p>
      </div>
    `;

    return this.sendMail({ to, subject, html });
  }

  /**
   * Send account deletion confirmation email (GDPR compliance)
   */
  async sendAccountDeletionEmail({ to, displayName = 'Pulse User' }) {
    const subject = 'Your Pulse Account Has Been Permanently Deleted';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b; background: #ffffff; border: 1px solid #fecaca; border-radius: 12px;">
        <h2 style="color: #dc2626; margin-bottom: 16px;">Account Deleted</h2>
        <p>Hi <strong>${displayName}</strong>,</p>
        <p>This email confirms that your Pulse account and all associated data have been <strong>permanently deleted</strong> as requested.</p>
        <div style="background: #fef2f2; border: 1px solid #fee2e2; padding: 16px; border-radius: 8px; margin: 20px 0; font-size: 13px; color: #991b1b;">
          <p style="margin: 0 0 8px 0;"><strong>The following data has been removed:</strong></p>
          <ul style="margin: 0; padding-left: 18px;">
            <li>Your profile and account information</li>
            <li>All messages you sent</li>
            <li>All files you uploaded</li>
            <li>Your friend connections and call history</li>
            <li>Poll votes, reactions, and thread participations</li>
            <li>Workspace memberships and invitations</li>
          </ul>
        </div>
        <p style="font-size: 13px; color: #64748b;">This action is irreversible. If you believe this was done in error, please contact our support team within 30 days at <a href="mailto:support@pulse.app" style="color: #6366f1;">support@pulse.app</a>.</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
        <p style="font-size: 12px; color: #94a3b8;">This email was sent in compliance with GDPR Article 17 (Right to Erasure).<br />Pulse Security Team</p>
      </div>
    `;

    return this.sendMail({ to, subject, html });
  }

  /**
   * Send password reset link email
   */
  async sendPasswordResetEmail({ to, displayName = 'Pulse User', resetUrl }) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`\n🔗 [DEV PASSWORD RESET LINK] For ${to}: ${resetUrl}\n`);
    }
    const subject = 'Reset your password — Pulse';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #6366f1; margin-bottom: 16px;">Password Reset Request</h2>
        <p>Hi <strong>${displayName}</strong>,</p>
        <p>We received a request to reset the password for your Pulse account. Click the button below to set a new password:</p>
        <div style="margin: 28px 0; text-align: center;">
          <a href="${resetUrl}" style="background-color: #6366f1; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
            Reset Password
          </a>
        </div>
        <p style="font-size: 13px; color: #64748b;">If the button above does not work, copy and paste this link into your browser:</p>
        <p style="font-size: 12px; word-break: break-all; color: #6366f1;">${resetUrl}</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
        <p style="font-size: 12px; color: #94a3b8;">This link will expire in 1 hour. If you did not request a password reset, you can safely ignore this email — your account is still secure.</p>
      </div>
    `;

    return this.sendMail({ to, subject, html });
  }
}

module.exports = new EmailService();
