// Utility functions for decrypting files stored in IPFS
// The encrypted file format is: [12 bytes IV][ciphertext]

/**
 * Extracts IV and ciphertext from the combined encrypted blob
 * Format: First 12 bytes = IV, rest = ciphertext
 */
export function extractIvAndCiphertext(combinedBuffer: ArrayBuffer): { iv: Uint8Array; ciphertext: ArrayBuffer } {
  const combined = new Uint8Array(combinedBuffer);
  const iv = combined.slice(0, 12);
  const ciphertext = combined.slice(12).buffer;
  return { iv, ciphertext };
}

/**
 * Decrypts a file that was encrypted with AES-GCM and stored in IPFS
 * @param encryptedBlob - The combined IV + ciphertext blob
 * @param wrappedKeyBase64 - The wrapped key from the upload (base64 encoded JSON)
 * @param walletAddress - The wallet address that signed the key
 */
export async function decryptStoredFile(
  encryptedBlob: ArrayBuffer,
  wrappedKeyBase64: string,
  walletAddress?: string | null
): Promise<ArrayBuffer> {
  // 1. Extract IV and ciphertext
  const { iv, ciphertext } = extractIvAndCiphertext(encryptedBlob);

  // 2. Parse the wrapped key
  const wrappedKeyData = JSON.parse(atob(wrappedKeyBase64));
  // If walletAddress provided, validate owner matches; otherwise allow decryption (shared key)
  if (walletAddress && wrappedKeyData.owner !== walletAddress) {
    throw new Error('Wrapped key owner does not match wallet address');
  }

  // 3. Extract the raw key hex from the wrapped key
  // Format: "sig_locked_<hex>"
  const rawKeyHex = wrappedKeyData.ciphertext.replace('sig_locked_', '');
  const rawKeyBytes = new Uint8Array(
    rawKeyHex.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16))
  );

  // 4. Import the AES key
  const key = await window.crypto.subtle.importKey(
    'raw',
    rawKeyBytes,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  // 5. Decrypt
  const plaintext = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext
  );

  return plaintext;
}
// NOTE: `downloadAndDecryptFile` removed. Decryption will be handled server-side.
