import { clearStatusBanner, copyToClipboard, setStatusBanner } from '../utils/dom.js';
import { clampInteger } from '../utils/validators.js';

const CHARSETS = {
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{}|;:,.<>?'
};

const AMBIGUOUS_REGEX = /[0OIl1]/g;

/**
 * Generates a cryptographically uniform random integer in [0, maxExclusive)
 * using rejection sampling to eliminate modulo bias.
 * @param {number} maxExclusive
 * @returns {number}
 */
function secureRandomInt(maxExclusive) {
  const maxUint32 = 0x100000000;
  const limit = Math.floor(maxUint32 / maxExclusive) * maxExclusive;
  const buf = new Uint32Array(1);

  while (true) {
    window.crypto.getRandomValues(buf);
    if (buf[0] < limit) {
      return buf[0] % maxExclusive;
    }
  }
}

/**
 * Shuffles an array in-place using Fisher-Yates backed by Web Crypto.
 * @template T
 * @param {T[]} arr
 * @returns {T[]}
 */
function secureShuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Evaluates password entropy and returns meter metadata.
 * @param {number} length
 * @param {number} poolSize
 * @returns {{ bits: number, percent: number, label: string, level: 'weak' | 'fair' | 'good' | 'strong' }}
 */
function evaluateStrength(length, poolSize) {
  if (length <= 0 || poolSize <= 1) {
    return { bits: 0, percent: 0, label: 'None', level: 'weak' };
  }
  const bits = Math.round(length * Math.log2(poolSize));
  const percent = Math.min(100, Math.max(8, Math.round((bits / 128) * 100)));

  if (bits < 45) return { bits, percent, label: 'Weak', level: 'weak' };
  if (bits < 70) return { bits, percent, label: 'Fair', level: 'fair' };
  if (bits < 95) return { bits, percent, label: 'Good', level: 'good' };
  return { bits, percent, label: 'Strong', level: 'strong' };
}

/**
 * Initializes the Password Generator tool.
 */
export function initPasswordGenerator() {
  const outputEl = document.getElementById('pwd-output');
  const copyBtn = document.getElementById('pwd-copy-btn');
  const generateBtn = document.getElementById('pwd-generate-btn');
  const clearBtn = document.getElementById('pwd-clear-btn');
  const lengthRange = document.getElementById('pwd-length-range');
  const lengthNumber = document.getElementById('pwd-length-number');
  const lengthValueEl = document.getElementById('pwd-length-value');
  const upperEl = document.getElementById('pwd-upper');
  const lowerEl = document.getElementById('pwd-lower');
  const digitsEl = document.getElementById('pwd-digits');
  const symbolsEl = document.getElementById('pwd-symbols');
  const noAmbiguousEl = document.getElementById('pwd-no-ambiguous');
  const strengthFill = document.getElementById('pwd-strength-fill');
  const strengthLabel = document.getElementById('pwd-strength-label');
  const entropyLabel = document.getElementById('pwd-entropy-label');
  const statusEl = document.getElementById('pwd-status');

  if (!outputEl || !lengthRange || !lengthNumber) return;

  let currentPassword = '';

  const updateStrengthUI = (length, poolSize) => {
    const strength = evaluateStrength(length, poolSize);
    strengthFill.style.width = `${strength.percent}%`;
    strengthFill.dataset.level = strength.level;
    strengthLabel.textContent = strength.label;
    entropyLabel.textContent = `${strength.bits} bits of entropy`;
  };

  const generatePassword = () => {
    if (!window.crypto || typeof window.crypto.getRandomValues !== 'function') {
      setStatusBanner(statusEl, 'error', 'Web Crypto API is unavailable in this browser.');
      return;
    }

    const length = clampInteger(lengthNumber.value, 8, 128, 20);
    lengthRange.value = String(length);
    lengthNumber.value = String(length);
    lengthValueEl.textContent = `${length} characters`;

    const activePools = [];
    if (upperEl.checked) activePools.push(CHARSETS.upper);
    if (lowerEl.checked) activePools.push(CHARSETS.lower);
    if (digitsEl.checked) activePools.push(CHARSETS.digits);
    if (symbolsEl.checked) activePools.push(CHARSETS.symbols);

    const filteredPools = activePools
      .map((pool) => (noAmbiguousEl.checked ? pool.replace(AMBIGUOUS_REGEX, '') : pool))
      .filter((pool) => pool.length > 0);

    if (filteredPools.length === 0) {
      currentPassword = '';
      outputEl.textContent = '';
      updateStrengthUI(0, 0);
      setStatusBanner(
        statusEl,
        'error',
        'Select at least one character set to generate a password.'
      );
      return;
    }

    clearStatusBanner(statusEl);
    const combinedPool = filteredPools.join('');

    // Guarantee at least one character from each selected pool
    const chars = filteredPools.map((pool) => pool[secureRandomInt(pool.length)]);
    while (chars.length < length) {
      chars.push(combinedPool[secureRandomInt(combinedPool.length)]);
    }

    currentPassword = secureShuffle(chars).join('');
    outputEl.textContent = currentPassword;
    updateStrengthUI(length, combinedPool.length);
  };

  const syncLengthFromRange = () => {
    lengthNumber.value = lengthRange.value;
    generatePassword();
  };

  const syncLengthFromNumber = () => {
    const clamped = clampInteger(lengthNumber.value, 8, 128, 20);
    lengthRange.value = String(clamped);
    lengthNumber.value = String(clamped);
    generatePassword();
  };

  lengthRange.addEventListener('input', syncLengthFromRange);
  lengthNumber.addEventListener('change', syncLengthFromNumber);

  [upperEl, lowerEl, digitsEl, symbolsEl, noAmbiguousEl].forEach((checkbox) => {
    checkbox.addEventListener('change', generatePassword);
  });

  generateBtn.addEventListener('click', generatePassword);

  copyBtn.addEventListener('click', () => {
    copyToClipboard(currentPassword, 'Password');
  });

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      currentPassword = '';
      outputEl.textContent = '';
      updateStrengthUI(0, 0);
      clearStatusBanner(statusEl);
    });
  }

  generatePassword();
}
