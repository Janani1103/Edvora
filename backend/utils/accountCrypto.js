import crypto from 'crypto';

// 32-byte encryption key derived from environment or fallback
const SECRET = process.env.BANK_ENCRYPTION_KEY || process.env.JWT_SECRET || 'lms_secure_bank_encryption_key_2026';
const KEY = crypto.createHash('sha256').update(String(SECRET)).digest(); // exactly 32 bytes for AES-256
const ALGO = 'aes-256-cbc';

/**
 * Encrypt a plain account number
 * @param {string} text 
 * @returns {string} encrypted string format: enc:<iv-hex>:<encrypted-hex>
 */
export const encryptAccount = (text) => {
  if (!text || typeof text !== 'string') return '';
  const trimmed = text.trim();
  if (!trimmed) return '';

  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGO, KEY, iv);
  let encrypted = cipher.update(trimmed, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return `enc:${iv.toString('hex')}:${encrypted}`;
};

/**
 * Decrypt an encrypted account number
 * @param {string} encryptedText 
 * @returns {string} plaintext account number
 */
export const decryptAccount = (encryptedText) => {
  if (!encryptedText || typeof encryptedText !== 'string') return '';
  const trimmed = encryptedText.trim();
  if (!trimmed) return '';

  if (!trimmed.startsWith('enc:')) {
    // If stored unencrypted (legacy data), return as is
    return trimmed;
  }

  try {
    const parts = trimmed.split(':');
    if (parts.length !== 3) return trimmed;
    const iv = Buffer.from(parts[1], 'hex');
    const ciphertext = parts[2];
    const decipher = crypto.createDecipheriv(ALGO, KEY, iv);
    let decrypted = decipher.update(ciphertext, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    console.error('Account decryption error:', err);
    return '';
  }
};

/**
 * Produce a masked representation e.g. "•••• 5555"
 * @param {string} rawOrEncrypted 
 * @returns {string} masked account number
 */
export const maskAccount = (rawOrEncrypted) => {
  if (!rawOrEncrypted) return '';
  const plain = decryptAccount(rawOrEncrypted);
  if (!plain) return '';
  if (plain.length <= 4) {
    return '•••• ' + plain;
  }
  return `•••• ${plain.slice(-4)}`;
};
