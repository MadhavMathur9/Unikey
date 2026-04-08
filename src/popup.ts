import { generatePassword, evaluateStrength } from './generator';
import { PasswordOptions } from './types';

document.addEventListener('DOMContentLoaded', () => {
  // UI Elements
  const passwordDisplay = document.getElementById('password-display') as HTMLInputElement | null;
  const btnCopy = document.getElementById('btn-copy') as HTMLButtonElement | null;
  const copyToast = document.getElementById('copy-toast');
  const btnRegenerate = document.getElementById('btn-regenerate') as HTMLButtonElement | null;
  
  const lengthSlider = document.getElementById('length-slider') as HTMLInputElement | null;
  const lengthValue = document.getElementById('length-value');
  
  const chkUppercase = document.getElementById('chk-uppercase') as HTMLInputElement | null;
  const chkLowercase = document.getElementById('chk-lowercase') as HTMLInputElement | null;
  const chkNumbers = document.getElementById('chk-numbers') as HTMLInputElement | null;
  const chkSymbols = document.getElementById('chk-symbols') as HTMLInputElement | null;
  
  const strengthBar = document.getElementById('strength-bar');
  const strengthLabel = document.getElementById('strength-label');
  const errorMsg = document.getElementById('error-message');

  // Verify all essential elements exist
  if (!passwordDisplay || !btnCopy || !copyToast || !btnRegenerate ||
      !lengthSlider || !lengthValue || !chkUppercase || !chkLowercase ||
      !chkNumbers || !chkSymbols || !strengthBar || !strengthLabel || !errorMsg) {
    console.error("Required DOM elements are missing.");
    return;
  }

  const checkboxes = [chkUppercase, chkLowercase, chkNumbers, chkSymbols];

  // State
  let isGenerating = false;

  // Load saved state
  chrome.storage.local.get(['length', 'options'], (result: { [key: string]: any }) => {
    if (result.length && typeof result.length === 'number') {
      lengthSlider.value = result.length.toString();
      lengthValue.textContent = result.length.toString();
    }
    
    if (result.options) {
      chkUppercase.checked = !!result.options.uppercase;
      chkLowercase.checked = !!result.options.lowercase;
      chkNumbers.checked = !!result.options.numbers;
      chkSymbols.checked = !!result.options.symbols;
      
      // Safety fallback: if somehow all are off from storage, default to lowercase + numbers
      if (!chkUppercase.checked && !chkLowercase.checked && !chkNumbers.checked && !chkSymbols.checked) {
        chkLowercase.checked = true;
        chkNumbers.checked = true;
      }
    } else {
      // Fresh install fallback if storage is empty
      chkUppercase.checked = true;
      chkLowercase.checked = true;
      chkNumbers.checked = true;
      chkSymbols.checked = true;
    }

    updateSliderFill(lengthSlider);
    // Generate initial password
    handleGenerate();
  });

  // Event Listeners
  lengthSlider.addEventListener('input', (e) => {
    const target = e.target as HTMLInputElement;
    lengthValue.textContent = target.value;
    updateSliderFill(target);
    handleGenerate();
  });

  checkboxes.forEach(chk => {
    chk.addEventListener('change', handleGenerate);
  });

  btnRegenerate.addEventListener('click', handleGenerate);
  btnCopy.addEventListener('click', handleCopy);

  // Core Logic Wrapper
  function handleGenerate() {
    if (isGenerating) return; // simple debounce
    
    let length = parseInt(lengthSlider!.value, 10);
    
    const options: PasswordOptions = {
      uppercase: chkUppercase!.checked,
      lowercase: chkLowercase!.checked,
      numbers: chkNumbers!.checked,
      symbols: chkSymbols!.checked
    };

    const activeCategories = Object.values(options).filter(Boolean).length;

    if (activeCategories === 0) {
      btnRegenerate!.disabled = true;
      btnCopy!.disabled = true;
      errorMsg!.classList.remove('hidden');
      errorMsg!.textContent = "Select at least one character type";
      // Don't empty the password field entirely, but dim it or just leave it
      // as it was, while updating strength to weak.
      updateStrength('Weak');
      saveSettings(length, options);
      return;
    }

    btnRegenerate!.disabled = false;
    btnCopy!.disabled = false;
    errorMsg!.classList.add('hidden');

    let clampedLength = length;
    const minRequired = Math.max(4, activeCategories);
    
    if (length < minRequired) {
      clampedLength = minRequired;
      // Visually clamp the slider
      lengthSlider!.value = clampedLength.toString();
      lengthValue!.textContent = clampedLength.toString();
      updateSliderFill(lengthSlider!);
      
      errorMsg!.textContent = `Length increased to ${clampedLength} to fit options`;
      errorMsg!.classList.remove('hidden');
      
      // Auto-hide the message after a short delay
      setTimeout(() => {
        errorMsg!.classList.add('hidden');
      }, 3000);
    }
    
    if (clampedLength > 64) {
      clampedLength = 64;
      lengthSlider!.value = clampedLength.toString();
      lengthValue!.textContent = clampedLength.toString();
      updateSliderFill(lengthSlider!);
    }

    isGenerating = true;
    
    const pwd = generatePassword(clampedLength, options);
    passwordDisplay!.value = pwd;
    
    const strength = evaluateStrength(clampedLength, options);
    updateStrength(strength);
    
    saveSettings(clampedLength, options);
    
    isGenerating = false;
  }

  function updateStrength(strength: string) {
    strengthLabel!.textContent = strength;
    
    // Mapping strength text to CSS data-strength values
    let strengthAttr = 'weak';
    if (strength === 'Medium') strengthAttr = 'medium';
    else if (strength === 'Strong') strengthAttr = 'strong';
    else if (strength === 'Very Strong') strengthAttr = 'very-strong';
    
    strengthBar!.setAttribute('data-strength', strengthAttr);
  }

  async function handleCopy() {
    const pwd = passwordDisplay!.value;
    if (!pwd) return;

    try {
      await navigator.clipboard.writeText(pwd);
      showToast('Copied!');
    } catch (err) {
      console.error('Failed to copy text: ', err);
      // Fallback
      passwordDisplay!.select();
      document.execCommand('copy');
      showToast('Copied!');
    }
  }

  function showToast(message: string) {
    copyToast!.textContent = message;
    copyToast!.classList.remove('hidden');
    
    setTimeout(() => {
      copyToast!.classList.add('hidden');
    }, 2000);
  }

  function saveSettings(length: number, options: PasswordOptions) {
    chrome.storage.local.set({ length, options });
  }

  function updateSliderFill(slider: HTMLInputElement) {
    const min = parseFloat(slider.min) || 4;
    const max = parseFloat(slider.max) || 64;
    const val = parseFloat(slider.value);
    const percent = ((val - min) / (max - min)) * 100;
    slider.style.setProperty('--val', `${percent}%`);
  }
});
