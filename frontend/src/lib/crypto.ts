import * as sodium from 'libsodium-wrappers';

// Initialize sodium
await sodium.ready;

// Key derivation with Argon2
export async function deriveKey(passphrase: string, salt: Uint8Array): Promise<Uint8Array> {
  return sodium.crypto_pwhash(
    32, // key length
    sodium.from_string(passphrase),
    salt,
    sodium.crypto_pwhash_OPSLIMIT_MODERATE,
    sodium.crypto_pwhash_MEMLIMIT_MODERATE,
    sodium.crypto_pwhash_ALG_ARGON2ID13
  );
}

// Encrypt data with AES-GCM
export async function encryptData(data: Uint8Array, key: Uint8Array): Promise<{ ciphertext: Uint8Array; nonce: Uint8Array; tag: Uint8Array }> {
  const nonce = sodium.randombytes_buf(sodium.crypto_aead_aegis256_NPUBBYTES);
  const result = sodium.crypto_aead_aegis256_encrypt(data, null, null, nonce, key);
  
  // Split the result into ciphertext and tag
  const ciphertext = result.slice(0, data.length);
  const tag = result.slice(data.length);
  
  return { ciphertext, nonce, tag };
}

// Decrypt data with AES-GCM
export async function decryptData(ciphertext: Uint8Array, key: Uint8Array, nonce: Uint8Array, tag: Uint8Array): Promise<Uint8Array> {
  const combined = new Uint8Array(ciphertext.length + tag.length);
  combined.set(ciphertext);
  combined.set(tag, ciphertext.length);
  
  return sodium.crypto_aead_aegis256_decrypt(null, combined, null, nonce, key);
}

// Generate a random salt
export function generateSalt(): Uint8Array {
  return sodium.randombytes_buf(sodium.crypto_pwhash_SALTBYTES);
}