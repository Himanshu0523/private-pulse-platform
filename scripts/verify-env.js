/**
 * Pulse Platform — Environment Variable Validator
 * Verifies that all required environment variables are present and valid
 * across all defined architectural categories before boot.
 */

const fs = require('fs');
const path = require('path');

// Auto-load env file if present
const possibleEnvPaths = [
  path.join(__dirname, '../server/.env'),
  path.join(__dirname, '../.env'),
];

for (const envPath of possibleEnvPaths) {
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    content.split(/\r?\n/).forEach((line) => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
        const idx = trimmed.indexOf('=');
        const k = trimmed.substring(0, idx).trim();
        let v = trimmed.substring(idx + 1).trim();
        // remove inline comments and surrounding quotes
        if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1);
        else if (v.startsWith("'") && v.endsWith("'")) v = v.slice(1, -1);
        else if (v.includes('#')) v = v.split('#')[0].trim();
        if (!process.env[k]) {
          process.env[k] = v;
        }
      }
    });
  }
}

const envCategories = {
  DATABASE: [
    { key: 'MONGO_URI', required: true, example: 'mongodb://localhost:27017/pulse_chat' }
  ],
  REDIS: [
    { key: 'REDIS_HOST', required: true, example: '127.0.0.1' },
    { key: 'REDIS_PORT', required: true, example: '6379' },
    { key: 'REDIS_PASSWORD', required: false, example: '' }
  ],
  JWT: [
    { key: 'JWT_ACCESS_SECRET', required: true, example: 'super_secure_access_secret_min32chars' },
    { key: 'JWT_REFRESH_SECRET', required: true, example: 'super_secure_refresh_secret_min32chars' }
  ],
  SOCKET: [
    { key: 'PORT', required: true, example: '5000' },
    { key: 'CLIENT_URL', required: true, example: 'http://localhost:5173' }
  ],
  MEDIASOUP: [
    { key: 'MEDIASOUP_LISTEN_IP', required: false, example: '0.0.0.0' },
    { key: 'MEDIASOUP_ANNOUNCED_IP', required: false, example: '127.0.0.1' }
  ],
  STORAGE: [
    { key: 'UPLOAD_DIR', required: false, example: 'uploads' },
    { key: 'MAX_FILE_SIZE', required: false, example: '5242880' },
    { key: 'CLOUDINARY_CLOUD_NAME', required: false, example: 'your_cloud_name' },
    { key: 'CLOUDINARY_API_KEY', required: false, example: 'your_api_key' },
    { key: 'CLOUDINARY_API_SECRET', required: false, example: 'your_api_secret' }
  ],
  EMAIL: [
    { key: 'SMTP_HOST', required: false, example: 'smtp.gmail.com' },
    { key: 'SMTP_PORT', required: false, example: '587' },
    { key: 'SMTP_USER', required: false, example: 'your_email@gmail.com' },
    { key: 'SMTP_PASS', required: false, example: 'your_app_password' },
    { key: 'EMAIL_FROM', required: false, example: 'noreply@pulse.app' }
  ],
  AI: [
    { key: 'GROQ_API_KEY', required: false, example: 'gsk_your_groq_api_key' },
    { key: 'PINECONE_API_KEY', required: false, example: 'your_pinecone_api_key' }
  ],
  INTEGRATIONS: [
    { key: 'GITHUB_CLIENT_ID', required: false, example: 'gh_client_id' },
    { key: 'GITHUB_CLIENT_SECRET', required: false, example: 'gh_client_secret' },
    { key: 'WEBHOOK_SECRET', required: false, example: 'webhook_signing_secret' }
  ],
  SECURITY: [
    { key: 'BCRYPT_SALT_ROUNDS', required: false, example: '10' },
    { key: 'ENCRYPTION_KEY', required: false, example: '32_character_hex_encryption_key' }
  ],
  OBSERVABILITY: [
    { key: 'NODE_ENV', required: true, example: 'development' },
    { key: 'LOG_LEVEL', required: false, example: 'debug' }
  ]
};

function validateEnvironment() {
  console.log('\n🔍 [Pulse Environment Check] Validating environment configurations...\n');

  let missingRequired = [];
  let missingOptional = [];

  for (const [category, vars] of Object.entries(envCategories)) {
    console.log(`📂 Category: [${category}]`);
    vars.forEach(({ key, required, example }) => {
      const val = process.env[key];
      if (val && val.trim().length > 0) {
        const masked = val.length > 8 ? `${val.substring(0, 3)}...${val.substring(val.length - 3)}` : '******';
        console.log(`  ✅ ${key} = ${masked}`);
      } else if (required) {
        console.log(`  ❌ ${key} (MISSING - REQUIRED) -> Example: ${example}`);
        missingRequired.push({ category, key, example });
      } else {
        console.log(`  ⚠️  ${key} (Not Set - Optional) -> Default/Fallback will be used`);
        missingOptional.push({ category, key, example });
      }
    });
    console.log('');
  }

  if (missingRequired.length > 0) {
    console.error('❌ Environment validation failed! Missing required environment variables:');
    missingRequired.forEach(item => {
      console.error(`   - [${item.category}] ${item.key} (e.g. ${item.example})`);
    });
    process.exit(1);
  } else {
    console.log('✨ All required environment variables are verified successfully!\n');
  }
}

if (require.main === module) {
  // Load .env if dotenv exists
  try {
    require('dotenv').config({ path: path.join(__dirname, '..', 'server', '.env') });
  } catch (e) {
    // dotenv might not be in root
  }
  validateEnvironment();
}

module.exports = { validateEnvironment, envCategories };
