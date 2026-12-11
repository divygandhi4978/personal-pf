/**
 * Browser Self-Test Suite (Equivalent to tests/test_tampering.py)
 */
const CryptoSelfTest = (() => {
  async function runAll() {
    const logs = [];
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    const sampleText = "Confidential Engineering & FinTech Record #2026";
    const sampleBytes = encoder.encode(sampleText).buffer;
    const validPassword = "StrongPassword@2026!";

    logs.push("Running local Web Crypto verification suite...\n");

    // 1. Encrypt & Decrypt Round-Trip
    const encrypted = await CryptoEngine.encryptBytes(sampleBytes, validPassword);
    const decrypted = await CryptoEngine.decryptBytes(encrypted.buffer, validPassword);
    if (decoder.decode(decrypted) !== sampleText) {
      throw new Error("Round-trip decryption mismatch.");
    }
    logs.push("[PASS] 1. Encrypt & Decrypt round-trip integrity verified.");

    // 2. Wrong Password Detection
    let wrongPwdRejected = false;
    try {
      await CryptoEngine.decryptBytes(encrypted.buffer, "WrongPassword#999");
    } catch (err) {
      wrongPwdRejected = err.message === "Incorrect password or corrupted encrypted file.";
    }
    if (!wrongPwdRejected) {
      throw new Error("Failed to reject wrong password.");
    }
    logs.push("[PASS] 2. Wrong password rejected with expected error.");

    // 3. Ciphertext / Token Tampering Detection
    const tamperedPayload = new Uint8Array(encrypted);
    const targetIdx = Math.floor(tamperedPayload.length / 2);
    tamperedPayload[targetIdx] = tamperedPayload[targetIdx] === 65 ? 66 : 65; // Flip 1 byte

    let tamperRejected = false;
    try {
      await CryptoEngine.decryptBytes(tamperedPayload.buffer, validPassword);
    } catch (err) {
      tamperRejected = err.message === "Incorrect password or corrupted encrypted file.";
    }
    if (!tamperRejected) {
      throw new Error("Failed to detect ciphertext tampering.");
    }
    logs.push("[PASS] 3. Modified ciphertext tampering detected and rejected.");

    // 4. Salt Tampering Detection
    const tamperedSalt = new Uint8Array(encrypted);
    tamperedSalt[0] ^= 0xff;

    let saltTamperRejected = false;
    try {
      await CryptoEngine.decryptBytes(tamperedSalt.buffer, validPassword);
    } catch (err) {
      saltTamperRejected = err.message === "Incorrect password or corrupted encrypted file.";
    }
    if (!saltTamperRejected) {
      throw new Error("Failed to detect salt tampering.");
    }
    logs.push("[PASS] 4. Salt modification detected and rejected.");

    logs.push("\nAll 4 cryptographic security checks passed.");
    return logs.join("\n");
  }

  return { runAll };
})();