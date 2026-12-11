# 🔐 Secure File Encryption Tool (Client-Side Web Edition)

A zero-backend web application that performs authenticated file encryption and decryption **100% locally in the browser** using the Web Crypto API.

## Key Capabilities

- **Zero Server Uploads**: All file reading, key derivation, encryption, and decryption happen in local browser memory.
- **Any File Type Supported**: Works on documents (`.pdf`, `.docx`), media (`.mp4`, `.png`), archives (`.zip`), or any binary file.
- **Python Cross-Compatibility**: Uses the exact binary layout (`16-byte salt` + URL-safe Base64 `Fernet` token) and `PBKDF2-HMAC-SHA256` (`600,000` iterations) as the Python `cryptography` implementation.
- **Tampering & Wrong-Password Detection**: Verifies HMAC-SHA256 before decrypting; modified ciphertext or incorrect passwords fail immediately with `"Incorrect password or corrupted encrypted file."`

## Running Locally & Deploying

- **Run Locally**: Double-click `index.html` in any modern browser (Chrome, Edge, Firefox, Safari) or serve with any static server (`npx serve .` or `python -m http.server 8000`).
- **Deploy to Web**: Upload the folder directly to **GitHub Pages**, **Netlify**, **Vercel**, or **Cloudflare Pages**—no build step or backend server required.