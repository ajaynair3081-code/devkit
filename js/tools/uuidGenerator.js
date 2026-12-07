import { clearStatusBanner, copyToClipboard, setStatusBanner } from '../utils/dom.js';
import { clampInteger } from '../utils/validators.js';

/**
 * Generates a cryptographically secure RFC 4122 version 4 UUID.
 * @returns {string}
 */
function generateRawUuidV4() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }

  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // Version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // Variant 10xx

  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'));
  return [
    hex.slice(0, 4).join(''),
    hex.slice(4, 6).join(''),
    hex.slice(6, 8).join(''),
    hex.slice(8, 10).join(''),
    hex.slice(10, 16).join('')
  ].join('-');
}

/**
 * Applies user formatting preferences to a canonical UUID string.
 * @param {string} uuid
 * @param {{ uppercase: boolean, noHyphens: boolean, urn: boolean }} options
 * @returns {string}
 */
function formatUuid(uuid, options) {
  let result = uuid;
  if (options.noHyphens) {
    result = result.replace(/-/g, '');
  }
  if (options.uppercase) {
    result = result.toUpperCase();
  }
  if (options.urn) {
    result = `urn:uuid:${result}`;
  }
  return result;
}

/**
 * Initializes the UUID Generator tool.
 */
export function initUuidGenerator() {
  const generateBtn = document.getElementById('uuid-generate-btn');
  const copyAllBtn = document.getElementById('uuid-copy-all-btn');
  const clearBtn = document.getElementById('uuid-clear-btn');
  const countInput = document.getElementById('uuid-count');
  const uppercaseEl = document.getElementById('uuid-uppercase');
  const noHyphensEl = document.getElementById('uuid-no-hyphens');
  const urnEl = document.getElementById('uuid-urn');
  const listEl = document.getElementById('uuid-list');
  const statusEl = document.getElementById('uuid-status');

  if (!listEl || !countInput) return;

  /** @type {string[]} */
  let currentRawUuids = [];

  const getOptions = () => ({
    uppercase: Boolean(uppercaseEl.checked),
    noHyphens: Boolean(noHyphensEl.checked),
    urn: Boolean(urnEl.checked)
  });

  const renderList = () => {
    listEl.replaceChildren();
    const options = getOptions();

    if (currentRawUuids.length === 0) {
      const emptyItem = document.createElement('li');
      emptyItem.className = 'output-list-item';
      const emptyText = document.createElement('span');
      emptyText.className = 'output-list-value';
      emptyText.style.color = 'var(--text-muted)';
      emptyText.textContent = 'No UUIDs generated yet. Click "Generate UUIDs" to create new ones.';
      emptyItem.appendChild(emptyText);
      listEl.appendChild(emptyItem);
      return;
    }

    currentRawUuids.forEach((rawUuid, index) => {
      const formatted = formatUuid(rawUuid, options);
      const item = document.createElement('li');
      item.className = 'output-list-item';

      const valueSpan = document.createElement('span');
      valueSpan.className = 'output-list-value';
      valueSpan.textContent = formatted;

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn btn-ghost btn-sm';
      copyBtn.textContent = 'Copy';
      copyBtn.setAttribute('aria-label', `Copy UUID ${index + 1}`);
      copyBtn.addEventListener('click', () => {
        copyToClipboard(formatted, 'UUID');
      });

      item.append(valueSpan, copyBtn);
      listEl.appendChild(item);
    });
  };

  const generateBatch = () => {
    if (!window.crypto || typeof window.crypto.getRandomValues !== 'function') {
      setStatusBanner(statusEl, 'error', 'Web Crypto API is unavailable in this browser.');
      return;
    }

    const parsedRaw = Number.parseInt(countInput.value, 10);
    const count = clampInteger(countInput.value, 1, 50, 5);
    countInput.value = String(count);

    if (Number.isNaN(parsedRaw) || parsedRaw < 1 || parsedRaw > 50) {
      setStatusBanner(statusEl, 'warning', 'Count must be between 1 and 50. Adjusted to a valid value.');
    } else {
      clearStatusBanner(statusEl);
    }

    currentRawUuids = Array.from({ length: count }, () => generateRawUuidV4());
    renderList();
  };

  generateBtn.addEventListener('click', generateBatch);
  uppercaseEl.addEventListener('change', renderList);
  noHyphensEl.addEventListener('change', renderList);
  urnEl.addEventListener('change', renderList);

  copyAllBtn.addEventListener('click', () => {
    const options = getOptions();
    const joined = currentRawUuids.map((u) => formatUuid(u, options)).join('\n');
    copyToClipboard(joined, 'All UUIDs');
  });

  clearBtn.addEventListener('click', () => {
    currentRawUuids = [];
    clearStatusBanner(statusEl);
    renderList();
  });

  generateBatch();
}
