import { PasswordOptions, StrengthLevel } from './types';

/**
 * Generates a cryptographically secure random password.
 * 
 * @param length - Desired length of the password.
 * @param options - Which character categories to include.
 * @returns The generated password.
 */
export function generatePassword(length: number, options: PasswordOptions): string {
  const CHAR_SETS = {
    uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    lowercase: 'abcdefghijklmnopqrstuvwxyz',
    numbers: '0123456789',
    symbols: '!@#$%^&*()_+~`|}{[]:;?><,./-='
  };

  // Collect the chosen sets
  let availableSets: string[] = [];
  if (options.uppercase) availableSets.push(CHAR_SETS.uppercase);
  if (options.lowercase) availableSets.push(CHAR_SETS.lowercase);
  if (options.numbers) availableSets.push(CHAR_SETS.numbers);
  if (options.symbols) availableSets.push(CHAR_SETS.symbols);

  // If no sets are selected, return empty string (caller should prevent this UI-side)
  if (availableSets.length === 0) {
    return '';
  }

  // Adjust length if it's too short to fit at least one character from each selected category
  const actualLength = Math.max(length, availableSets.length);

  let passwordArr: string[] = [];

  // Guarantee at least one character from each selected category
  for (let i = 0; i < availableSets.length; i++) {
    const charset = availableSets[i];
    passwordArr.push(getRandomChar(charset));
  }

  const combinedPool = availableSets.join('');

  // Fill remaining slots
  const remainingLength = actualLength - availableSets.length;
  for (let i = 0; i < remainingLength; i++) {
    passwordArr.push(getRandomChar(combinedPool));
  }

  shuffleArray(passwordArr);

  return passwordArr.join('');
}

/**
 * Gets a cryptographically secure random character from a given string.
 */
function getRandomChar(charset: string): string {
  // Use typed array to get a random 32-bit integer
  const randomBuffer = new Uint32Array(1);
  crypto.getRandomValues(randomBuffer);
  
  const randomIndex = randomBuffer[0] % charset.length;
  return charset[randomIndex];
}

/**
 * Shuffles an array in place using the Fisher-Yates algorithm.
 */
function shuffleArray(array: string[]): void {
  for (let i = array.length - 1; i > 0; i--) {
    const randomBuffer = new Uint32Array(1);
    crypto.getRandomValues(randomBuffer);
    const j = randomBuffer[0] % (i + 1);
    
    // Swap elements array[i] and array[j]
    [array[i], array[j]] = [array[j], array[i]];
  }
}

/**
 * Evaluates the strength of a password using Shannon Entropy.
 * Entropy (bits) = L * log2(R)
 * where L is length, and R is the size of the pool of possible characters.
 */
export function evaluateStrength(length: number, options: PasswordOptions): StrengthLevel {
  let poolSize = 0;
  if (options.uppercase) poolSize += 26;
  if (options.lowercase) poolSize += 26;
  if (options.numbers) poolSize += 10;
  if (options.symbols) poolSize += 29; // based on the CHAR_SETS in generatePassword

  if (poolSize === 0 || length === 0) return 'Weak';

  // Calculate Shannon entropy
  const entropy = length * Math.log2(poolSize);

  // Grading based on standard entropy thresholds
  if (entropy < 40) return 'Weak';
  if (entropy < 60) return 'Medium';
  if (entropy < 80) return 'Strong';
  return 'Very Strong';
}
