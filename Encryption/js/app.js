(() => {
  // DOM Elements
  const dropZone = document.getElementById("drop-zone");
  const fileInput = document.getElementById("file-input");
  const fileDisplay = document.getElementById("file-display");
  const browseBtn = document.getElementById("browse-btn");
  const fileMeta = document.getElementById("file-meta");
  const fileSizeEl = document.getElementById("file-size");
  const fileTypeEl = document.getElementById("file-type");

  const passwordInput = document.getElementById("password-input");
  const strengthBarFill = document.getElementById("strength-bar-fill");
  const passwordStrengthText = document.getElementById("password-strength");
  const showPasswordToggle = document.getElementById("show-password-toggle");

  const encryptBtn = document.getElementById("encrypt-btn");
  const decryptBtn = document.getElementById("decrypt-btn");
  const clearBtn = document.getElementById("clear-btn");

  const alertBox = document.getElementById("alert-box");
  const alertTitle = document.getElementById("alert-title");
  const alertMessage = document.getElementById("alert-message");
  const alertClose = document.getElementById("alert-close");

  const statusSpinner = document.getElementById("status-spinner");
  const statusText = document.getElementById("status-text");

  const runTestsBtn = document.getElementById("run-tests-btn");
  const testOutput = document.getElementById("test-output");

  const confirmModal = document.getElementById("confirm-modal");
  const modalTitle = document.getElementById("modal-title");
  const modalMessage = document.getElementById("modal-message");
  const modalCancel = document.getElementById("modal-cancel");
  const modalConfirm = document.getElementById("modal-confirm");

  // Application State
  let selectedFile = null;
  let isBusy = false;

  // ==========================================
  // Helpers
  // ==========================================

  function formatBytes(bytes) {
    if (bytes === 0) return "0 B";
    const units = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    const value = bytes / Math.pow(1024, i);
    return `${value.toFixed(i === 0 ? 0 : 2)} ${units[i]}`;
  }

  function setStatus(message, loading = false) {
    statusText.textContent = message;
    if (loading) {
      statusSpinner.classList.remove("hidden");
    } else {
      statusSpinner.classList.add("hidden");
    }
  }

  function showAlert(type, title, message) {
    alertBox.className = `alert-box ${type}`;
    alertTitle.textContent = title;
    alertMessage.textContent = message;
  }

  function hideAlert() {
    alertBox.classList.add("hidden");
  }

  function setBusy(busy) {
    isBusy = busy;
    encryptBtn.disabled = busy;
    decryptBtn.disabled = busy;
    clearBtn.disabled = busy;
    browseBtn.disabled = busy;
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

  function askConfirmation(title, message) {
    return new Promise((resolve) => {
      modalTitle.textContent = title;
      modalMessage.textContent = message;
      confirmModal.classList.remove("hidden");

      const cleanup = (result) => {
        confirmModal.classList.add("hidden");
        modalConfirm.removeEventListener("click", onConfirm);
        modalCancel.removeEventListener("click", onCancel);
        resolve(result);
      };

      const onConfirm = () => cleanup(true);
      const onCancel = () => cleanup(false);

      modalConfirm.addEventListener("click", onConfirm);
      modalCancel.addEventListener("click", onCancel);
    });
  }

  // ==========================================
  // File Selection
  // ==========================================

  function handleFileSelected(file) {
    if (!file) return;
    selectedFile = file;
    fileDisplay.value = file.name;
    fileSizeEl.textContent = formatBytes(file.size);
    fileTypeEl.textContent = file.type || "Binary / Any file type";
    fileMeta.classList.remove("hidden");
    hideAlert();
    setStatus("File selected");
  }

  browseBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    fileInput.click();
  });

  dropZone.addEventListener("click", () => {
    fileInput.click();
  });

  dropZone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInput.click();
    }
  });

  fileInput.addEventListener("change", () => {
    if (fileInput.files && fileInput.files[0]) {
      handleFileSelected(fileInput.files[0]);
    }
  });

  dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropZone.classList.add("drag-over");
  });

  dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("drag-over");
  });

  dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("drag-over");
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  });

  // ==========================================
  // Password Strength & Validation
  // ==========================================

  function updatePasswordStrength() {
    const pwd = passwordInput.value;

    if (!pwd) {
      passwordStrengthText.textContent = "Password strength: Not entered";
      strengthBarFill.style.width = "0%";
      strengthBarFill.style.backgroundColor = "var(--text-muted)";
      return;
    }

    const hasUpper = /[A-Z]/.test(pwd);
    const hasLower = /[a-z]/.test(pwd);
    const hasDigit = /\d/.test(pwd);
    const hasSpecial = /[^A-Za-z0-9]/.test(pwd);
    const varietyCount = [hasUpper, hasLower, hasDigit, hasSpecial].filter(Boolean).length;

    if (pwd.length < 8) {
      passwordStrengthText.textContent = "Password strength: Too short";
      strengthBarFill.style.width = "20%";
      strengthBarFill.style.backgroundColor = "#e74c3c";
    } else if (pwd.length < 12 || varietyCount < 2) {
      passwordStrengthText.textContent = "Password strength: Weak";
      strengthBarFill.style.width = "45%";
      strengthBarFill.style.backgroundColor = "#f39c12";
    } else if (pwd.length < 16 || varietyCount < 3) {
      passwordStrengthText.textContent = "Password strength: Medium";
      strengthBarFill.style.width = "75%";
      strengthBarFill.style.backgroundColor = "#3498db";
    } else {
      passwordStrengthText.textContent = "Password strength: Strong";
      strengthBarFill.style.width = "100%";
      strengthBarFill.style.backgroundColor = "#00bc8c";
    }
  }

  function validatePassword() {
    const pwd = passwordInput.value;

    if (!pwd) {
      showAlert("warning", "Password Required", "Please enter a password.");
      passwordInput.focus();
      return false;
    }

    if (pwd.length < 8) {
      showAlert(
        "warning",
        "Weak Password",
        "Password must contain at least 8 characters."
      );
      passwordInput.focus();
      return false;
    }

    return true;
  }

  passwordInput.addEventListener("input", updatePasswordStrength);

  showPasswordToggle.addEventListener("change", () => {
    passwordInput.type = showPasswordToggle.checked ? "text" : "password";
  });

  // ==========================================
  // Clear Fields
  // ==========================================

  function clearFields() {
    selectedFile = null;
    fileInput.value = "";
    fileDisplay.value = "";
    fileMeta.classList.add("hidden");

    passwordInput.value = "";
    passwordInput.type = "password";
    showPasswordToggle.checked = false;

    updatePasswordStrength();
    hideAlert();
    setStatus("Ready", false);
  }

  clearBtn.addEventListener("click", clearFields);
  alertClose.addEventListener("click", hideAlert);

  // ==========================================
  // Encrypt Selected File
  // ==========================================

  encryptBtn.addEventListener("click", async () => {
    if (isBusy) return;
    hideAlert();

    if (!selectedFile) {
      showAlert("warning", "File Required", "Please select a file first.");
      return;
    }

    if (!validatePassword()) {
      return;
    }

    if (selectedFile.name.toLowerCase().endsWith(".enc")) {
      showAlert(
        "warning",
        "Invalid File",
        "This file already appears to be encrypted."
      );
      return;
    }

    const outputFilename = `${selectedFile.name}.enc`;

    try {
      setBusy(true);
      setStatus("Deriving key & encrypting locally...", true);

      // Yield a frame so spinner renders before PBKDF2 begins
      await new Promise((r) => setTimeout(r, 20));

      const plainBuffer = await selectedFile.arrayBuffer();
      const encryptedBytes = await CryptoEngine.encryptBytes(
        plainBuffer,
        passwordInput.value
      );

      triggerBrowserDownload(encryptedBytes, outputFilename);

      setStatus("Encryption completed", false);
      showAlert(
        "info",
        "Encryption Successful",
        `File encrypted locally in your browser!\nDownloaded file: ${outputFilename}`
      );
    } catch (error) {
      setStatus("Encryption failed", false);
      showAlert(
        "error",
        "Encryption Failed",
        `An error occurred:\n${error.message}`
      );
    } finally {
      setBusy(false);
    }
  });

  // ==========================================
  // Decrypt Selected File
  // ==========================================

  decryptBtn.addEventListener("click", async () => {
    if (isBusy) return;
    hideAlert();

    if (!selectedFile) {
      showAlert(
        "warning",
        "File Required",
        "Please select an encrypted file first."
      );
      return;
    }

    if (!validatePassword()) {
      return;
    }

    const isEncExtension = selectedFile.name.toLowerCase().endsWith(".enc");

    if (!isEncExtension) {
      const proceed = await askConfirmation(
        "File Type Warning",
        "The selected file does not have a .enc extension.\n\nAre you sure you want to try decrypting it?"
      );
      if (!proceed) {
        setStatus("Decryption cancelled", false);
        return;
      }
    }

    const outputFilename = isEncExtension
      ? selectedFile.name.slice(0, -4)
      : `${selectedFile.name}.decrypted`;

    try {
      setBusy(true);
      setStatus("Verifying password & decrypting...", true);

      await new Promise((r) => setTimeout(r, 20));

      const encryptedBuffer = await selectedFile.arrayBuffer();
      const decryptedBytes = await CryptoEngine.decryptBytes(
        encryptedBuffer,
        passwordInput.value
      );

      triggerBrowserDownload(decryptedBytes, outputFilename);

      setStatus("Decryption completed", false);
      showAlert(
        "info",
        "Decryption Successful",
        `File decrypted and integrity verified!\nDownloaded file: ${outputFilename}`
      );
    } catch (error) {
      setStatus("Decryption failed", false);
      showAlert("error", "Decryption Failed", error.message);
    } finally {
      setBusy(false);
    }
  });

  // ==========================================
  // Built-in Self-Test Runner
  // ==========================================

  runTestsBtn.addEventListener("click", async () => {
    testOutput.classList.remove("hidden");
    testOutput.textContent = "Running tests (PBKDF2 600,000 iterations)...";
    try {
      const report = await CryptoSelfTest.runAll();
      testOutput.textContent = report;
    } catch (err) {
      testOutput.textContent = `[FAIL] ${err.message}`;
    }
  });
})();