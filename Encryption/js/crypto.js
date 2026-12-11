/**
 * Local Browser Cryptography Engine
 * Binary-compatible with Python `cryptography.fernet.Fernet` + `PBKDF2HMAC`
 *
 * File binary layout:
 *   [ 16-byte random salt ] + [ URL-safe Base64 Fernet token ]
 *
 * Fernet token binary layout (before URL-safe Base64 encoding):
 *   Version (1 byte: 0x80)
 *   Timestamp (8 bytes: big-endian uint64 seconds)
 *   IV (16 bytes: random AES-CBC IV)
 *   Ciphertext (N * 16 bytes: AES-128-CBC with PKCS#7 padding)
 *   HMAC (32 bytes: HMAC-SHA256 over Version || Timestamp || IV || Ciphertext)
 */

const CryptoEngine = (() => {
  const PBKDF2_ITERATIONS = 600000;
  const SALT_LENGTH = 16;
  const IV_LENGTH = 16;
  const HMAC_LENGTH = 32;
  const FERNET_VERSION = 0x80;
  // Minimum decoded Fernet token: 1 (ver) + 8 (ts) + 16 (iv) + 16 (1 block) + 32 (hmac) = 73 bytes
  const MIN_FERNET_BYTES = 73;

  const textEncoder = new TextEncoder();
  const textDecoder = new TextDecoder("utf-8", { fatal: true });

  function assertWebCryptoAvailable() {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error(
        "Web Crypto API is unavailable. Please open this page over HTTPS, localhost, or a local file."
      );
    }
  }

  /**
   * Derive 32-byte key from password and 16-byte salt via PBKDF2-HMAC-SHA256,
   * split into 16-byte HMAC signing key and 16-byte AES-128-CBC encryption key.
   */
  async function generateKeys(password, salt) {
    assertWebCryptoAvailable();

    const baseKey = await window.crypto.subtle.importKey(
      "raw",
      textEncoder.encode(password),
      "PBKDF2",
      false,
      ["deriveBits"]
    );

    const derivedBits = await window.crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: salt,
        iterations: PBKDF2_ITERATIONS,
        hash: "SHA-256",
      },
      baseKey,
      256 // 32 bytes
    );

    const fullKey = new Uint8Array(derivedBits);
    const signingKeyBytes = fullKey.slice(0, 16);
    const encryptionKeyBytes = fullKey.slice(16, 32);

    const signingKey = await window.crypto.subtle.importKey(
      "raw",
      signingKeyBytes,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign", "verify"]
    );

    const encryptionKey = await window.crypto.subtle.importKey(
      "raw",
      encryptionKeyBytes,
      { name: "AES-CBC" },
      false,
      ["encrypt", "decrypt"]
    );

    return { signingKey, encryptionKey };
  }

  /**
   * Chunked Uint8Array -> URL-safe Base64 ASCII Uint8Array
   * Avoids call-stack limits on large files (videos, archives, etc.).
   */
  function encodeUrlSafeBase64Bytes(bytes) {
    const CHUNK_SIZE = 0x8000; // 32 KB
    let binary = "";
    for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
      const slice = bytes.subarray(i, i + CHUNK_SIZE);
      binary += String.fromCharCode.apply(null, slice);
    }
    const base64Url = btoa(binary)
      .replace(/\+/g, "-")
      .replace(/\//g, "_");
    return textEncoder.encode(base64Url);
  }

  /**
   * URL-safe Base64 ASCII Uint8Array -> Uint8Array
   */
  function decodeUrlSafeBase64Bytes(asciiBytes) {
    let base64Url;
    try {
      base64Url = textDecoder.decode(asciiBytes).trim();
    } catch {
      throw new Error("Incorrect password or corrupted encrypted file.");
    }

    const base64 = base64Url
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    let binary;
    try {
      binary = atob(base64);
    } catch {
      throw new Error("Incorrect password or corrupted encrypted file.");
    }

    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  }

  /**
   * Encrypt raw file bytes using password.
   * Returns a Uint8Array formatted identically to Python's `encrypt_file`.
   */
  async function encryptBytes(plainBuffer, password) {
    const salt = window.crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
    const iv = window.crypto.getRandomValues(new Uint8Array(IV_LENGTH));
    const { signingKey, encryptionKey } = await generateKeys(password, salt);

    const ciphertextBuffer = await window.crypto.subtle.encrypt(
      { name: "AES-CBC", iv: iv },
      encryptionKey,
      plainBuffer
    );
    const ciphertext = new Uint8Array(ciphertextBuffer);

    // 8-byte big-endian Unix timestamp (seconds)
    const timestampBytes = new Uint8Array(8);
    const timestampView = new DataView(timestampBytes.buffer);
    timestampView.setBigUint64(0, BigInt(Math.floor(Date.now() / 1000)), false);

    // Build payload to sign: Version (1) || Timestamp (8) || IV (16) || Ciphertext
    const signedPayload = new Uint8Array(1 + 8 + IV_LENGTH + ciphertext.length);
    signedPayload[0] = FERNET_VERSION;
    signedPayload.set(timestampBytes, 1);
    signedPayload.set(iv, 9);
    signedPayload.set(ciphertext, 25);

    const hmacBuffer = await window.crypto.subtle.sign(
      "HMAC",
      signingKey,
      signedPayload
    );
    const hmac = new Uint8Array(hmacBuffer);

    // Complete binary Fernet token
    const rawFernetToken = new Uint8Array(signedPayload.length + HMAC_LENGTH);
    rawFernetToken.set(signedPayload, 0);
    rawFernetToken.set(hmac, signedPayload.length);

    // URL-safe Base64 ASCII encoding (matching Python Fernet output)
    const encodedFernetToken = encodeUrlSafeBase64Bytes(rawFernetToken);

    // Prepend 16-byte raw salt
    const finalOutput = new Uint8Array(SALT_LENGTH + encodedFernetToken.length);
    finalOutput.set(salt, 0);
    finalOutput.set(encodedFernetToken, SALT_LENGTH);

    return finalOutput;
  }

  /**
   * Verify password and HMAC integrity, then decrypt encrypted file bytes.
   * Throws Error("Incorrect password or corrupted encrypted file.") on wrong password or tampering.
   */
  async function decryptBytes(encryptedBuffer, password) {
    if (!encryptedBuffer || encryptedBuffer.byteLength <= SALT_LENGTH) {
      throw new Error("Incorrect password or corrupted encrypted file.");
    }

    const fullBytes = new Uint8Array(encryptedBuffer);
    const salt = fullBytes.slice(0, SALT_LENGTH);
    const encodedToken = fullBytes.slice(SALT_LENGTH);

    const rawFernetToken = decodeUrlSafeBase64Bytes(encodedToken);

    if (
      rawFernetToken.length < MIN_FERNET_BYTES ||
      rawFernetToken[0] !== FERNET_VERSION
    ) {
      throw new Error("Incorrect password or corrupted encrypted file.");
    }

    const signedPayloadEnd = rawFernetToken.length - HMAC_LENGTH;
    const signedPayload = rawFernetToken.slice(0, signedPayloadEnd);
    const receivedHmac = rawFernetToken.slice(signedPayloadEnd);
    const iv = rawFernetToken.slice(9, 25);
    const ciphertext = rawFernetToken.slice(25, signedPayloadEnd);

    const { signingKey, encryptionKey } = await generateKeys(password, salt);

    // Constant-time HMAC verification before decryption (tamper & wrong-password detection)
    const isAuthentic = await window.crypto.subtle.verify(
      "HMAC",
      signingKey,
      receivedHmac,
      signedPayload
    );

    if (!isAuthentic) {
      throw new Error("Incorrect password or corrupted encrypted file.");
    }

    try {
      const decryptedBuffer = await window.crypto.subtle.decrypt(
        { name: "AES-CBC", iv: iv },
        encryptionKey,
        ciphertext
      );
      return new Uint8Array(decryptedBuffer);
    } catch {
      throw new Error("Incorrect password or corrupted encrypted file.");
    }
  }

  /**
   * Verify whether the password can decrypt the file without returning plaintext.
   */
  async function verifyPassword(encryptedBuffer, password) {
    await decryptBytes(encryptedBuffer, password);
    return true;
  }

  return {
    encryptBytes,
    decryptBytes,
    verifyPassword,
  };
})();