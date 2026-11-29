import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import readline from 'readline';

const ROOT_DIR = process.cwd();
const ENV_PATH = path.join(ROOT_DIR, '.env');
const ENC_PATH = path.join(ROOT_DIR, '.env.enc');
const KEY_PATH = path.join(ROOT_DIR, '.env.key');

function askPassword(promptText) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    rl.question(promptText, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function deriveKeyFromSecret(secret, salt) {
  return crypto.scryptSync(secret, salt, 32);
}

async function resolveSecret(mode) {
  // 1. Explicit environment variable
  if (process.env.ENV_SECRET_KEY && process.env.ENV_SECRET_KEY.trim()) {
    return { secret: process.env.ENV_SECRET_KEY.trim(), source: 'ENV_SECRET_KEY' };
  }

  // 2. Local .env.key file (gitignored, never pushed to GitHub)
  if (fs.existsSync(KEY_PATH)) {
    const keyContent = fs.readFileSync(KEY_PATH, 'utf-8').trim();
    if (keyContent) {
      return { secret: keyContent, source: '.env.key' };
    }
  }

  // 3. For non-interactive encrypt, generate a cryptographically strong 256-bit key in .env.key
  if (mode === 'encrypt' && !process.stdin.isTTY) {
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(KEY_PATH, `${generated}\n`, 'utf-8');
    return { secret: generated, source: '.env.key (moi tao)' };
  }

  // 4. Interactive passphrase prompt
  const entered = await askPassword(
    mode === 'encrypt'
      ? 'Nhap mat khau ma hoa .env (Enter de tu tao khoa manh vao .env.key): '
      : 'Nhap mat khau giai ma .env.enc (hoac dat file .env.key): '
  );

  if (!entered && mode === 'encrypt') {
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(KEY_PATH, `${generated}\n`, 'utf-8');
    return { secret: generated, source: '.env.key (moi tao)' };
  }

  if (!entered) {
    throw new Error('Can cung cap mat khau hoac file .env.key de giai ma!');
  }

  return { secret: entered, source: 'mat khau thu cong' };
}

async function encryptEnv() {
  if (!fs.existsSync(ENV_PATH)) {
    throw new Error('Khong tim thay file .env de ma hoa.');
  }

  const plaintext = fs.readFileSync(ENV_PATH, 'utf-8');
  const { secret, source } = await resolveSecret('encrypt');

  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = deriveKeyFromSecret(secret, salt);

  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf-8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  const payload = {
    version: 1,
    algorithm: 'aes-256-gcm',
    kdf: 'scrypt',
    encryptedAt: new Date().toISOString(),
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
    ciphertext: encrypted.toString('base64'),
  };

  fs.writeFileSync(ENC_PATH, `${JSON.stringify(payload, null, 2)}\n`, 'utf-8');
  console.log(`[OK] Da ma hoa .env -> .env.enc bang AES-256-GCM (nguon khoa: ${source}).`);
  console.log('[INFO] File .env va .env.key da nam trong .gitignore (an toan khi push GitHub).');
}

async function decryptEnv() {
  if (!fs.existsSync(ENC_PATH)) {
    throw new Error('Khong tim thay file .env.enc de giai ma.');
  }

  const payload = JSON.parse(fs.readFileSync(ENC_PATH, 'utf-8'));
  const { secret } = await resolveSecret('decrypt');

  const salt = Buffer.from(payload.salt, 'base64');
  const iv = Buffer.from(payload.iv, 'base64');
  const authTag = Buffer.from(payload.authTag, 'base64');
  const ciphertext = Buffer.from(payload.ciphertext, 'base64');
  const key = deriveKeyFromSecret(secret, salt);

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]).toString('utf-8');

  fs.writeFileSync(ENV_PATH, decrypted, 'utf-8');
  console.log('[OK] Da giai ma .env.enc -> .env thanh cong!');
}

const command = process.argv[2];
if (command === 'encrypt') {
  encryptEnv().catch((err) => {
    console.error('[ERROR]', err.message);
    process.exit(1);
  });
} else if (command === 'decrypt') {
  decryptEnv().catch((err) => {
    console.error('[ERROR]', err.message);
    process.exit(1);
  });
} else {
  console.log('Su dung: node scripts/env-crypto.mjs [encrypt|decrypt]');
  process.exit(1);
}
