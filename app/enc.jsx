"use client";

import { useState, useRef } from "react";

// ============================================================================
// Local Browser Cryptography Engine (PBKDF2-HMAC-SHA256 + Fernet AES-128-CBC)
// ============================================================================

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
  if (typeof window === "undefined" || !window.crypto || !window.crypto.subtle) {
    throw new Error(
      "Web Crypto API is unavailable. Please open this page over HTTPS, localhost, or a local file."
    );
  }
}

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
      salt,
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

function encodeUrlSafeBase64Bytes(bytes) {
  const CHUNK_SIZE = 0x8000; // 32 KB chunks to avoid call-stack limits on large files
  let binary = "";
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    const slice = bytes.subarray(i, i + CHUNK_SIZE);
    binary += String.fromCharCode.apply(null, slice);
  }
  const base64Url = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_");
  return textEncoder.encode(base64Url);
}

function decodeUrlSafeBase64Bytes(asciiBytes) {
  let base64Url;
  try {
    base64Url = textDecoder.decode(asciiBytes).trim();
  } catch {
    throw new Error("Incorrect password or corrupted encrypted file.");
  }

  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");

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

async function encryptBytes(plainBuffer, password) {
  const salt = window.crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
  const iv = window.crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const { signingKey, encryptionKey } = await generateKeys(password, salt);

  const ciphertextBuffer = await window.crypto.subtle.encrypt(
    { name: "AES-CBC", iv },
    encryptionKey,
    plainBuffer
  );
  const ciphertext = new Uint8Array(ciphertextBuffer);

  // 8-byte big-endian Unix timestamp (seconds)
  const timestampBytes = new Uint8Array(8);
  const timestampView = new DataView(timestampBytes.buffer);
  timestampView.setBigUint64(0, BigInt(Math.floor(Date.now() / 1000)), false);

  // Payload to sign: Version (1) || Timestamp (8) || IV (16) || Ciphertext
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

  // Constant-time HMAC verification before decryption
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
      { name: "AES-CBC", iv },
      encryptionKey,
      ciphertext
    );
    return new Uint8Array(decryptedBuffer);
  } catch {
    throw new Error("Incorrect password or corrupted encrypted file.");
  }
}

async function runCryptoSelfTests() {
  const logs = [];
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const sampleText = "Confidential Engineering & FinTech Record #2026";
  const sampleBytes = encoder.encode(sampleText).buffer;
  const validPassword = "StrongPassword@2026!";

  logs.push("Running local Web Crypto verification suite...\n");

  // 1. Encrypt & Decrypt Round-Trip
  const encrypted = await encryptBytes(sampleBytes, validPassword);
  const decrypted = await decryptBytes(encrypted.buffer, validPassword);
  if (decoder.decode(decrypted) !== sampleText) {
    throw new Error("Round-trip decryption mismatch.");
  }
  logs.push("[PASS] 1. Encrypt & Decrypt round-trip integrity verified.");

  // 2. Wrong Password Detection
  let wrongPwdRejected = false;
  try {
    await decryptBytes(encrypted.buffer, "WrongPassword#999");
  } catch (err) {
    wrongPwdRejected =
      err.message === "Incorrect password or corrupted encrypted file.";
  }
  if (!wrongPwdRejected) {
    throw new Error("Failed to reject wrong password.");
  }
  logs.push("[PASS] 2. Wrong password rejected with expected error.");

  // 3. Ciphertext / Token Tampering Detection
  const tamperedPayload = new Uint8Array(encrypted);
  const targetIdx = Math.floor(tamperedPayload.length / 2);
  tamperedPayload[targetIdx] = tamperedPayload[targetIdx] === 65 ? 66 : 65;

  let tamperRejected = false;
  try {
    await decryptBytes(tamperedPayload.buffer, validPassword);
  } catch (err) {
    tamperRejected =
      err.message === "Incorrect password or corrupted encrypted file.";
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
    await decryptBytes(tamperedSalt.buffer, validPassword);
  } catch (err) {
    saltTamperRejected =
      err.message === "Incorrect password or corrupted encrypted file.";
  }
  if (!saltTamperRejected) {
    throw new Error("Failed to detect salt tampering.");
  }
  logs.push("[PASS] 4. Salt modification detected and rejected.");

  logs.push("\nAll 4 cryptographic security checks passed.");
  return logs.join("\n");
}

// ============================================================================
// UI Helpers
// ============================================================================

function formatBytes(bytes) {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const value = bytes / Math.pow(1024, i);
  return `${value.toFixed(i === 0 ? 0 : 2)} ${units[i]}`;
}

function getPasswordStrength(pwd) {
  if (!pwd) {
    return {
      label: "Not entered",
      width: "0%",
      barClass: "bg-zinc-600",
      textClass: "text-zinc-500",
    };
  }

  const hasUpper = /[A-Z]/.test(pwd);
  const hasLower = /[a-z]/.test(pwd);
  const hasDigit = /\d/.test(pwd);
  const hasSpecial = /[^A-Za-z0-9]/.test(pwd);
  const varietyCount = [hasUpper, hasLower, hasDigit, hasSpecial].filter(
    Boolean
  ).length;

  if (pwd.length < 8) {
    return {
      label: "Too short",
      width: "20%",
      barClass: "bg-rose-500",
      textClass: "text-rose-400",
    };
  }
  if (pwd.length < 12 || varietyCount < 2) {
    return {
      label: "Weak",
      width: "45%",
      barClass: "bg-amber-400",
      textClass: "text-amber-400",
    };
  }
  if (pwd.length < 16 || varietyCount < 3) {
    return {
      label: "Medium",
      width: "75%",
      barClass: "bg-[#a885ff]",
      textClass: "text-[#a885ff]",
    };
  }
  return {
    label: "Strong",
    width: "100%",
    barClass: "bg-emerald-400",
    textClass: "text-emerald-400",
  };
}

function triggerBrowserDownload(uint8Array, filename) {
  const blob = new Blob([uint8Array], { type: "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// ============================================================================
// Main Component
// ============================================================================

export default function SecureFileEncryptionTool() {
  const fileInputRef = useRef(null);
  const passwordInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [isBusy, setIsBusy] = useState(false);
  const [status, setStatus] = useState("Ready");
  const [alert, setAlert] = useState(null); // { type: 'info' | 'warning' | 'error', title, message }

  const [testOutput, setTestOutput] = useState(null);
  const [isTesting, setIsTesting] = useState(false);

  const [confirmModal, setConfirmModal] = useState(null); // { title, message, resolve }

  const strength = getPasswordStrength(password);

  // --------------------------------------------------------------------------
  // Handlers
  // --------------------------------------------------------------------------

  const handleFileSelected = (file) => {
    if (!file) return;
    setSelectedFile(file);
    setAlert(null);
    setStatus("File selected");
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  const validatePassword = () => {
    if (!password) {
      setAlert({
        type: "warning",
        title: "Password Required",
        message: "Please enter a password.",
      });
      passwordInputRef.current?.focus();
      return false;
    }

    if (password.length < 8) {
      setAlert({
        type: "warning",
        title: "Weak Password",
        message: "Password must contain at least 8 characters.",
      });
      passwordInputRef.current?.focus();
      return false;
    }

    return true;
  };

  const askConfirmation = (title, message) => {
    return new Promise((resolve) => {
      setConfirmModal({ title, message, resolve });
    });
  };

  const handleModalDecision = (decision) => {
    if (confirmModal?.resolve) {
      confirmModal.resolve(decision);
    }
    setConfirmModal(null);
  };

  const handleEncrypt = async () => {
    if (isBusy) return;
    setAlert(null);

    if (!selectedFile) {
      setAlert({
        type: "warning",
        title: "File Required",
        message: "Please select a file first.",
      });
      return;
    }

    if (!validatePassword()) return;

    if (selectedFile.name.toLowerCase().endsWith(".enc")) {
      setAlert({
        type: "warning",
        title: "Invalid File",
        message: "This file already appears to be encrypted.",
      });
      return;
    }

    const outputFilename = `${selectedFile.name}.enc`;

    try {
      setIsBusy(true);
      setStatus("Deriving key & encrypting locally...");

      // Yield a frame so spinner renders before PBKDF2 begins
      await new Promise((r) => setTimeout(r, 20));

      const plainBuffer = await selectedFile.arrayBuffer();
      const encryptedBytes = await encryptBytes(plainBuffer, password);

      triggerBrowserDownload(encryptedBytes, outputFilename);

      setStatus("Encryption completed");
      setAlert({
        type: "info",
        title: "Encryption Successful",
        message: `File encrypted locally in your browser!\nDownloaded file: ${outputFilename}`,
      });
    } catch (error) {
      setStatus("Encryption failed");
      setAlert({
        type: "error",
        title: "Encryption Failed",
        message: `An error occurred:\n${error.message}`,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleDecrypt = async () => {
    if (isBusy) return;
    setAlert(null);

    if (!selectedFile) {
      setAlert({
        type: "warning",
        title: "File Required",
        message: "Please select an encrypted file first.",
      });
      return;
    }

    if (!validatePassword()) return;

    const isEncExtension = selectedFile.name.toLowerCase().endsWith(".enc");

    if (!isEncExtension) {
      const proceed = await askConfirmation(
        "File Type Warning",
        "The selected file does not have a .enc extension.\n\nAre you sure you want to try decrypting it?"
      );
      if (!proceed) {
        setStatus("Decryption cancelled");
        return;
      }
    }

    const outputFilename = isEncExtension
      ? selectedFile.name.slice(0, -4)
      : `${selectedFile.name}.decrypted`;

    try {
      setIsBusy(true);
      setStatus("Verifying password & decrypting...");

      await new Promise((r) => setTimeout(r, 20));

      const encryptedBuffer = await selectedFile.arrayBuffer();
      const decryptedBytes = await decryptBytes(encryptedBuffer, password);

      triggerBrowserDownload(decryptedBytes, outputFilename);

      setStatus("Decryption completed");
      setAlert({
        type: "info",
        title: "Decryption Successful",
        message: `File decrypted and integrity verified!\nDownloaded file: ${outputFilename}`,
      });
    } catch (error) {
      setStatus("Decryption failed");
      setAlert({
        type: "error",
        title: "Decryption Failed",
        message: error.message,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleClear = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setPassword("");
    setShowPassword(false);
    setAlert(null);
    setStatus("Ready");
  };

  const handleRunTests = async () => {
    if (isTesting) return;
    setIsTesting(true);
    setTestOutput("Running tests (PBKDF2 600,000 iterations)...");
    await new Promise((r) => setTimeout(r, 20));
    try {
      const report = await runCryptoSelfTests();
      setTestOutput(report);
    } catch (err) {
      setTestOutput(`[FAIL] ${err.message}`);
    } finally {
      setIsTesting(false);
    }
  };

  // --------------------------------------------------------------------------
  // Render
  // --------------------------------------------------------------------------

  return (
    <section className="relative min-h-screen bg-black py-16 sm:py-24 border-t border-white/10 overflow-hidden text-white">
      {/* Ambient Violet Glow (Reference UI Signature) */}
      <div className="absolute left-1/2 top-1/3 -translate-x-1/2 w-[1100px] h-[450px] bg-[#83479a]/10 blur-[140px] rounded-full pointer-events-none" />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 relative">
        {/* Top Eyebrow & Privacy Pill */}
        <div className="text-center space-y-4 mb-10">
          <p className="text-[#83479a] uppercase tracking-wider font-semibold text-xs sm:text-sm">
            Zero-Knowledge Browser Cryptography • Zero Server Uploads
          </p>

          <div className="inline-flex items-center gap-2.5 bg-white/5 border border-white/10 rounded-full px-5 py-2 text-xs font-semibold text-zinc-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            100% Client-Side Web Crypto Engine
          </div>
        </div>

        {/* Main Glassmorphic Card */}
        <div className="rounded-3xl border border-white/10 overflow-hidden bg-[#0c0b10]/90 backdrop-blur-xl shadow-2xl">
          {/* Card Header */}
          <div className="px-6 sm:px-8 py-7 border-b border-white/10 bg-[#1b1325]/40">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
              <div>
                <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
                  Secure File Encryption
                </h1>
                <p className="text-zinc-400 mt-1.5 text-sm sm:text-base">
                  Protect any file locally with password-based encryption
                </p>
                <p className="text-[#a885ff] text-xs sm:text-sm mt-2 font-medium">
                  PBKDF2-HMAC-SHA256 (600k iterations) + Fernet AES-128-CBC
                </p>
              </div>

              {/* Live Status Readout */}
              <div className="text-left md:text-right shrink-0">
                <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">
                  Engine Status
                </p>
                <div className="flex items-center md:justify-end gap-2.5 mt-1">
                  {isBusy && (
                    <span
                      className="w-4 h-4 rounded-full border-2 border-white/20 border-t-[#a885ff] animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  <p
                    className={`text-lg sm:text-xl font-bold ${
                      status.includes("failed")
                        ? "text-rose-400"
                        : status.includes("completed")
                        ? "text-emerald-400"
                        : "text-white"
                    }`}
                  >
                    {status}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Card Body */}
          <div className="p-6 sm:p-8 space-y-7">
            {/* 1. File Selection Section */}
            <div>
              <label
                htmlFor="file-input"
                className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2.5"
              >
                File
              </label>

              <div
                role="button"
                tabIndex={0}
                aria-label="Select or drop a file"
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={handleDrop}
                className={`rounded-2xl border border-dashed p-4 sm:p-5 transition-all duration-200 cursor-pointer ${
                  isDragOver
                    ? "border-[#a885ff] bg-[#83479a]/15"
                    : "border-white/15 bg-white/[0.02] hover:border-[#83479a]/70 hover:bg-[#83479a]/[0.05]"
                }`}
              >
                <input
                  ref={fileInputRef}
                  id="file-input"
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) {
                      handleFileSelected(e.target.files[0]);
                    }
                  }}
                />

                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    readOnly
                    value={selectedFile ? selectedFile.name : ""}
                    placeholder="Select a file or drag & drop anywhere here..."
                    aria-label="Selected file name"
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-sm sm:text-base text-white placeholder-zinc-500 outline-none cursor-pointer"
                  />
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                    className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-sm font-bold text-white transition disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                  >
                    Browse
                  </button>
                </div>

                {selectedFile && (
                  <div className="flex flex-wrap items-center gap-2.5 mt-3 text-xs text-zinc-400">
                    <span className="px-2.5 py-1 rounded-full bg-[#83479a]/20 border border-[#83479a]/30 text-[#a885ff] font-semibold">
                      {formatBytes(selectedFile.size)}
                    </span>
                    <span className="text-zinc-600">•</span>
                    <span>{selectedFile.type || "Binary / Any file type"}</span>
                  </div>
                )}
              </div>
            </div>

            {/* 2. Password Section */}
            <div>
              <label
                htmlFor="password-input"
                className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2.5"
              >
                Password
              </label>

              <input
                ref={passwordInputRef}
                id="password-input"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password (minimum 8 characters)"
                autoComplete="new-password"
                className="w-full bg-white/[0.04] border border-white/10 focus:border-[#83479a] rounded-xl px-4 py-3 text-sm sm:text-base text-white placeholder-zinc-500 outline-none transition"
              />

              {/* Password Strength Meter */}
              <div className="mt-3 space-y-2">
                <div
                  className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden"
                  aria-hidden="true"
                >
                  <div
                    className={`h-full transition-all duration-300 ${strength.barClass}`}
                    style={{ width: strength.width }}
                  />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-xs sm:text-sm text-zinc-400">
                    Password strength:{" "}
                    <span className={`font-semibold ${strength.textClass}`}>
                      {strength.label}
                    </span>
                  </p>

                  {/* Show Password Pill Toggle */}
                  <label
                    htmlFor="show-password-toggle"
                    className="inline-flex items-center gap-2.5 cursor-pointer select-none"
                  >
                    <input
                      id="show-password-toggle"
                      type="checkbox"
                      checked={showPassword}
                      onChange={(e) => setShowPassword(e.target.checked)}
                      className="sr-only peer"
                    />
                    <span className="relative w-10 h-5 rounded-full bg-white/10 border border-white/10 peer-checked:bg-[#83479a] peer-checked:border-[#83479a] transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-3.5 after:h-3.5 after:rounded-full after:bg-zinc-300 peer-checked:after:bg-white peer-checked:after:translate-x-5 after:transition-transform" />
                    <span className="text-xs sm:text-sm text-zinc-400">
                      Show password
                    </span>
                  </label>
                </div>
              </div>
            </div>

            {/* 3. Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-1">
              <button
                type="button"
                disabled={isBusy}
                onClick={handleEncrypt}
                className="px-8 py-3 rounded-full bg-[#83479a] hover:bg-[#9553af] text-white font-bold text-sm shadow-lg shadow-[#83479a]/25 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Encrypt File
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={handleDecrypt}
                className="px-8 py-3 rounded-full bg-[#1b1325] hover:bg-[#261b34] border border-[#83479a]/40 text-[#a885ff] hover:text-white font-bold text-sm transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Decrypt File
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={handleClear}
                className="px-7 py-3 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white font-bold text-sm transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Clear
              </button>
            </div>

            {/* 4. Alert Banner */}
            {alert && (
              <div
                role="alert"
                aria-live="assertive"
                className={`flex items-start justify-between gap-4 rounded-2xl border p-4 text-sm ${
                  alert.type === "info"
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                    : alert.type === "warning"
                    ? "bg-amber-500/10 border-amber-500/30 text-amber-200"
                    : "bg-rose-500/10 border-rose-500/30 text-rose-300"
                }`}
              >
                <div>
                  <strong className="block font-bold mb-0.5">
                    {alert.title}
                  </strong>
                  <p className="whitespace-pre-line opacity-90">
                    {alert.message}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Dismiss message"
                  onClick={() => setAlert(null)}
                  className="text-lg leading-none opacity-70 hover:opacity-100 transition px-1"
                >
                  ×
                </button>
              </div>
            )}

            {/* 5. Tampering Self-Test Output Drawer */}
            {testOutput && (
              <pre
                aria-live="polite"
                className="rounded-2xl bg-black/70 border border-white/10 p-5 font-mono text-xs text-zinc-300 whitespace-pre-wrap leading-relaxed overflow-x-auto"
              >
                {testOutput}
              </pre>
            )}
          </div>

          {/* Card Footer */}
          <div className="px-6 sm:px-8 py-5 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <p className="text-zinc-500 text-xs">
              Secure File Encryption Tool • Local Web Crypto Engine
            </p>

            <button
              type="button"
              disabled={isTesting}
              onClick={handleRunTests}
              className="text-xs font-semibold text-[#a885ff] hover:text-white underline underline-offset-4 transition disabled:opacity-50"
            >
              {isTesting
                ? "Running Self-Test..."
                : "Run Tampering & Crypto Self-Test"}
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal (Non-.enc Decryption Warning) */}
      {confirmModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0c0b10] p-7 shadow-2xl">
            <h2 id="modal-title" className="text-xl font-bold text-white mb-2">
              {confirmModal.title}
            </h2>
            <p className="text-sm text-zinc-400 whitespace-pre-line mb-6 leading-relaxed">
              {confirmModal.message}
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => handleModalDecision(false)}
                className="px-6 py-2.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 text-sm font-bold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleModalDecision(true)}
                className="px-6 py-2.5 rounded-full bg-[#83479a] hover:bg-[#9553af] text-white text-sm font-bold shadow-lg transition"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}