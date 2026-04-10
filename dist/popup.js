// src/generator.ts
function generatePassword(length, options) {
  const CHAR_SETS = {
    uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    lowercase: "abcdefghijklmnopqrstuvwxyz",
    numbers: "0123456789",
    symbols: "!@#$%^&*()_+~`|}{[]:;?><,./-="
  };
  let availableSets = [];
  if (options.uppercase) availableSets.push(CHAR_SETS.uppercase);
  if (options.lowercase) availableSets.push(CHAR_SETS.lowercase);
  if (options.numbers) availableSets.push(CHAR_SETS.numbers);
  if (options.symbols) availableSets.push(CHAR_SETS.symbols);
  if (availableSets.length === 0) {
    return "";
  }
  const actualLength = Math.max(length, availableSets.length);
  let passwordArr = [];
  for (let i = 0; i < availableSets.length; i++) {
    const charset = availableSets[i];
    passwordArr.push(getRandomChar(charset));
  }
  const combinedPool = availableSets.join("");
  const remainingLength = actualLength - availableSets.length;
  for (let i = 0; i < remainingLength; i++) {
    passwordArr.push(getRandomChar(combinedPool));
  }
  shuffleArray(passwordArr);
  return passwordArr.join("");
}
function getRandomChar(charset) {
  const randomBuffer = new Uint32Array(1);
  crypto.getRandomValues(randomBuffer);
  const randomIndex = randomBuffer[0] % charset.length;
  return charset[randomIndex];
}
function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const randomBuffer = new Uint32Array(1);
    crypto.getRandomValues(randomBuffer);
    const j = randomBuffer[0] % (i + 1);
    [array[i], array[j]] = [array[j], array[i]];
  }
}
function evaluateStrength(length, options) {
  let poolSize = 0;
  if (options.uppercase) poolSize += 26;
  if (options.lowercase) poolSize += 26;
  if (options.numbers) poolSize += 10;
  if (options.symbols) poolSize += 29;
  if (poolSize === 0 || length === 0) return "Weak";
  const entropy = length * Math.log2(poolSize);
  if (entropy < 40) return "Weak";
  if (entropy < 60) return "Medium";
  if (entropy < 80) return "Strong";
  return "Very Strong";
}

// src/popup.ts
document.addEventListener("DOMContentLoaded", () => {
  const passwordDisplay = document.getElementById("password-display");
  const btnCopy = document.getElementById("btn-copy");
  const copyToast = document.getElementById("copy-toast");
  const btnRegenerate = document.getElementById("btn-regenerate");
  const lengthSlider = document.getElementById("length-slider");
  const lengthValue = document.getElementById("length-value");
  const chkUppercase = document.getElementById("chk-uppercase");
  const chkLowercase = document.getElementById("chk-lowercase");
  const chkNumbers = document.getElementById("chk-numbers");
  const chkSymbols = document.getElementById("chk-symbols");
  const strengthBar = document.getElementById("strength-bar");
  const strengthLabel = document.getElementById("strength-label");
  const errorMsg = document.getElementById("error-message");
  if (!passwordDisplay || !btnCopy || !copyToast || !btnRegenerate || !lengthSlider || !lengthValue || !chkUppercase || !chkLowercase || !chkNumbers || !chkSymbols || !strengthBar || !strengthLabel || !errorMsg) {
    console.error("Required DOM elements are missing.");
    return;
  }
  const checkboxes = [chkUppercase, chkLowercase, chkNumbers, chkSymbols];
  let isGenerating = false;
  chrome.storage.local.get(["length", "options"], (result) => {
    if (result.length && typeof result.length === "number") {
      lengthSlider.value = result.length.toString();
      lengthValue.textContent = result.length.toString();
    }
    if (result.options) {
      chkUppercase.checked = !!result.options.uppercase;
      chkLowercase.checked = !!result.options.lowercase;
      chkNumbers.checked = !!result.options.numbers;
      chkSymbols.checked = !!result.options.symbols;
      if (!chkUppercase.checked && !chkLowercase.checked && !chkNumbers.checked && !chkSymbols.checked) {
        chkLowercase.checked = true;
        chkNumbers.checked = true;
      }
    } else {
      chkUppercase.checked = true;
      chkLowercase.checked = true;
      chkNumbers.checked = true;
      chkSymbols.checked = true;
    }
    updateSliderFill(lengthSlider);
    handleGenerate();
  });
  lengthSlider.addEventListener("input", (e) => {
    const target = e.target;
    lengthValue.textContent = target.value;
    updateSliderFill(target);
    handleGenerate();
  });
  checkboxes.forEach((chk) => {
    chk.addEventListener("change", handleGenerate);
  });
  btnRegenerate.addEventListener("click", handleGenerate);
  btnCopy.addEventListener("click", handleCopy);
  function handleGenerate() {
    if (isGenerating) return;
    let length = parseInt(lengthSlider.value, 10);
    const options = {
      uppercase: chkUppercase.checked,
      lowercase: chkLowercase.checked,
      numbers: chkNumbers.checked,
      symbols: chkSymbols.checked
    };
    const activeCategories = Object.values(options).filter(Boolean).length;
    if (activeCategories === 0) {
      btnRegenerate.disabled = true;
      btnCopy.disabled = true;
      errorMsg.classList.remove("hidden");
      errorMsg.textContent = "Select at least one character type";
      updateStrength("Weak");
      saveSettings(length, options);
      return;
    }
    btnRegenerate.disabled = false;
    btnCopy.disabled = false;
    errorMsg.classList.add("hidden");
    let clampedLength = length;
    const minRequired = Math.max(4, activeCategories);
    if (length < minRequired) {
      clampedLength = minRequired;
      lengthSlider.value = clampedLength.toString();
      lengthValue.textContent = clampedLength.toString();
      updateSliderFill(lengthSlider);
      errorMsg.textContent = `Length increased to ${clampedLength} to fit options`;
      errorMsg.classList.remove("hidden");
      setTimeout(() => {
        errorMsg.classList.add("hidden");
      }, 3e3);
    }
    if (clampedLength > 64) {
      clampedLength = 64;
      lengthSlider.value = clampedLength.toString();
      lengthValue.textContent = clampedLength.toString();
      updateSliderFill(lengthSlider);
    }
    isGenerating = true;
    const pwd = generatePassword(clampedLength, options);
    passwordDisplay.value = pwd;
    const strength = evaluateStrength(clampedLength, options);
    updateStrength(strength);
    saveSettings(clampedLength, options);
    isGenerating = false;
  }
  function updateStrength(strength) {
    strengthLabel.textContent = strength;
    let strengthAttr = "weak";
    if (strength === "Medium") strengthAttr = "medium";
    else if (strength === "Strong") strengthAttr = "strong";
    else if (strength === "Very Strong") strengthAttr = "very-strong";
    strengthBar.setAttribute("data-strength", strengthAttr);
  }
  async function handleCopy() {
    const pwd = passwordDisplay.value;
    if (!pwd) return;
    try {
      await navigator.clipboard.writeText(pwd);
      showToast("Copied!");
    } catch (err) {
      console.error("Failed to copy text: ", err);
      passwordDisplay.select();
      document.execCommand("copy");
      showToast("Copied!");
    }
  }
  function showToast(message) {
    copyToast.textContent = message;
    copyToast.classList.remove("hidden");
    setTimeout(() => {
      copyToast.classList.add("hidden");
    }, 2e3);
  }
  function saveSettings(length, options) {
    chrome.storage.local.set({ length, options });
  }
  function updateSliderFill(slider) {
    const min = parseFloat(slider.min) || 4;
    const max = parseFloat(slider.max) || 64;
    const val = parseFloat(slider.value);
    const percent = (val - min) / (max - min) * 100;
    slider.style.setProperty("--val", `${percent}%`);
  }
});
