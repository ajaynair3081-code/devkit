import {
  clearStatusBanner,
  copyToClipboard,
  setStatusBanner,
  updateTextMeta
} from '../utils/dom.js';
import { validateNonEmpty } from '../utils/validators.js';

/**
 * Encodes a UTF-8 string into Base64 (standard or URL-safe).
 * @param {string} text
 * @param {boolean} urlSafe
 * @returns {string}
 */
function encodeBase64Utf8(text, urlSafe) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  let encoded = window.btoa(binary);
  if (urlSafe) {
    encoded = encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  return encoded;
}

/**
 * Decodes a Base64 (standard or URL-safe) string back to UTF-8 text.
 * @param {string} base64Input
 * @returns {string}
 */
function decodeBase64Utf8(base64Input) {
  const compact = base64Input.replace(/\s+/g, '');
  let normalized = compact.replace(/-/g, '+').replace(/_/g, '/');

  if (normalized.length % 4 === 1) {
    throw new Error('Invalid Base64 length. Check for missing or extra characters.');
  }

  while (normalized.length % 4 !== 0) {
    normalized += '=';
  }

  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized)) {
    throw new Error('Input contains characters outside the valid Base64 alphabet.');
  }

  let binary;
  try {
    binary = window.atob(normalized);
  } catch {
    throw new Error('Malformed Base64 string. Please verify padding and characters.');
  }

  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Error('Decoded bytes do not form valid UTF-8 text.');
  }
}

/**
 * Initializes the Base64 Encoder / Decoder tool.
 */
export function initBase64Tool() {
  const inputEl = document.getElementById('b64-input');
  const outputEl = document.getElementById('b64-output');
  const urlSafeEl = document.getElementById('b64-urlsafe');
  const encodeBtn = document.getElementById('b64-encode-btn');
  const decodeBtn = document.getElementById('b64-decode-btn');
  const swapBtn = document.getElementById('b64-swap-btn');
  const copyBtn = document.getElementById('b64-copy-btn');
  const clearBtn = document.getElementById('b64-clear-btn');
  const statusEl = document.getElementById('b64-status');
  const inputMetaEl = document.getElementById('b64-input-meta');
  const outputMetaEl = document.getElementById('b64-output-meta');

  if (!inputEl || !outputEl) return;

  const refreshMeta = () => {
    updateTextMeta(inputMetaEl, inputEl.value);
    updateTextMeta(outputMetaEl, outputEl.value);
  };

  encodeBtn.addEventListener('click', () => {
    const raw = inputEl.value;
    if (raw.length === 0) {
      outputEl.value = '';
      refreshMeta();
      setStatusBanner(statusEl, 'error', 'Input is empty. Enter text to encode.');
      return;
    }

    try {
      outputEl.value = encodeBase64Utf8(raw, Boolean(urlSafeEl.checked));
      refreshMeta();
      setStatusBanner(statusEl, 'success', 'Text encoded to Base64 successfully.');
    } catch (err) {
      outputEl.value = '';
      refreshMeta();
      const message = err instanceof Error ? err.message : 'Unable to encode input.';
      setStatusBanner(statusEl, 'error', message);
    }
  });

  decodeBtn.addEventListener('click', () => {
    const raw = inputEl.value;
    const check = validateNonEmpty(raw, 'Base64 input');
    if (!check.valid) {
      outputEl.value = '';
      refreshMeta();
      setStatusBanner(statusEl, 'error', check.message);
      return;
    }

    try {
      outputEl.value = decodeBase64Utf8(raw);
      refreshMeta();
      setStatusBanner(statusEl, 'success', 'Base64 decoded to UTF-8 text successfully.');
    } catch (err) {
      outputEl.value = '';
      refreshMeta();
      const message = err instanceof Error ? err.message : 'Invalid Base64 input.';
      setStatusBanner(statusEl, 'error', message);
    }
  });

  swapBtn.addEventListener('click', () => {
    if (!outputEl.value) return;
    inputEl.value = outputEl.value;
    outputEl.value = '';
    refreshMeta();
    clearStatusBanner(statusEl);
    inputEl.focus();
  });

  inputEl.addEventListener('input', () => {
    refreshMeta();
    clearStatusBanner(statusEl);
  });

  copyBtn.addEventListener('click', () => {
    copyToClipboard(outputEl.value, 'Base64 output');
  });

  clearBtn.addEventListener('click', () => {
    inputEl.value = '';
    outputEl.value = '';
    refreshMeta();
    clearStatusBanner(statusEl);
    inputEl.focus();
  });

  refreshMeta();
}
