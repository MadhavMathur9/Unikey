/**
 * Options for generating a password.
 */
export interface PasswordOptions {
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
}

/**
 * Valid strength levels for the generated password.
 */
export type StrengthLevel = 'Weak' | 'Medium' | 'Strong' | 'Very Strong';
