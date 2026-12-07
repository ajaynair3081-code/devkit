import {
  clearStatusBanner,
  copyToClipboard,
  setStatusBanner,
  updateTextMeta
} from '../utils/dom.js';
import { validateNonEmpty } from '../utils/validators.js';

/**
 * Extracts query parameters from a URL or raw query string if present.
 * @param {string} text
 * @returns {Array<[string, string]>}
 */
function parseQueryEntries(text) {
  const trimmed = text.trim();
  if (!trimmed) return [];

  try {
    const parsedUrl = new URL(trimmed);
    return Array.from(parsedUrl.searchParams.entries());
  } catch {
    const qIndex = trimmed.indexOf('?');
    if (qIndex !== -1 && qIndex < trimmed.length - 1) {
      return Array.from(new URLSearchParams(trimmed.slice(qIndex + 1)).entries());
    }
    if (trimmed.includes('=') && !trimmed.includes('\n') && !trimmed.includes(' ')) {
      return Array.from(new URLSearchParams(trimmed).entries());
    }
    return [];
  }
}

/**
 * Renders parsed query parameters into the breakdown table using textContent.
 * @param {HTMLElement} wrapEl
 * @param {HTMLElement} tbodyEl
 * @param {string} sourceText
 */
function renderQueryBreakdown(wrapEl, tbodyEl, sourceText) {
  const entries = parseQueryEntries(sourceText);
  tbodyEl.replaceChildren();

  if (entries.length === 0) {
    wrapEl.hidden = true;
    return;
  }

  for (const [key, value] of entries) {
    const row = document.createElement('tr');
    const keyCell = document.createElement('td');
    const valCell = document.createElement('td');
    keyCell.textContent = key;
    valCell.textContent = value;
    row.append(keyCell, valCell);
    tbodyEl.appendChild(row);
  }

  wrapEl.hidden = false;
}

/**
 * Initializes the URL Encoder / Decoder tool.
 */
export function initUrlTool() {
  const inputEl = document.getElementById('url-input');
  const outputEl = document.getElementById('url-output');
  const modeEl = document.getElementById('url-mode');
  const plusSpaceEl = document.getElementById('url-plus-space');
  const encodeBtn = document.getElementById('url-encode-btn');
  const decodeBtn = document.getElementById('url-decode-btn');
  const swapBtn = document.getElementById('url-swap-btn');
  const copyBtn = document.getElementById('url-copy-btn');
  const clearBtn = document.getElementById('url-clear-btn');
  const statusEl = document.getElementById('url-status');
  const paramsWrap = document.getElementById('url-params-wrap');
  const paramsBody = document.getElementById('url-params-body');
  const inputMetaEl = document.getElementById('url-input-meta');
  const outputMetaEl = document.getElementById('url-output-meta');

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
      paramsWrap.hidden = true;
      setStatusBanner(statusEl, 'error', 'Input is empty. Enter a URL or text to encode.');
      return;
    }

    try {
      let encoded =
        modeEl.value === 'full' ? encodeURI(raw) : encodeURIComponent(raw);

      if (plusSpaceEl.checked && modeEl.value === 'component') {
        encoded = encoded.replace(/%20/g, '+');
      }

      outputEl.value = encoded;
      refreshMeta();
      renderQueryBreakdown(paramsWrap, paramsBody, raw);
      setStatusBanner(statusEl, 'success', 'URL encoded successfully.');
    } catch {
      outputEl.value = '';
      refreshMeta();
      paramsWrap.hidden = true;
      setStatusBanner(
        statusEl,
        'error',
        'Input contains lone Unicode surrogates that cannot be percent-encoded.'
      );
    }
  });

  decodeBtn.addEventListener('click', () => {
    const raw = inputEl.value;
    const check = validateNonEmpty(raw, 'URL input');
    if (!check.valid) {
      outputEl.value = '';
      refreshMeta();
      paramsWrap.hidden = true;
      setStatusBanner(statusEl, 'error', check.message);
      return;
    }

    try {
      const prepared = plusSpaceEl.checked ? raw.replace(/\+/g, '%20') : raw;
      const decoded =
        modeEl.value === 'full' ? decodeURI(prepared) : decodeURIComponent(prepared);

      outputEl.value = decoded;
      refreshMeta();
      renderQueryBreakdown(paramsWrap, paramsBody, decoded);
      setStatusBanner(statusEl, 'success', 'URL decoded successfully.');
    } catch {
      outputEl.value = '';
      refreshMeta();
      paramsWrap.hidden = true;
      setStatusBanner(
        statusEl,
        'error',
        'Malformed percent-encoding in URL input (for example, an incomplete % escape).'
      );
    }
  });

  swapBtn.addEventListener('click', () => {
    if (!outputEl.value) return;
    inputEl.value = outputEl.value;
    outputEl.value = '';
    refreshMeta();
    clearStatusBanner(statusEl);
    renderQueryBreakdown(paramsWrap, paramsBody, inputEl.value);
    inputEl.focus();
  });

  inputEl.addEventListener('input', () => {
    refreshMeta();
    clearStatusBanner(statusEl);
    renderQueryBreakdown(paramsWrap, paramsBody, inputEl.value);
  });

  copyBtn.addEventListener('click', () => {
    copyToClipboard(outputEl.value, 'URL output');
  });

  clearBtn.addEventListener('click', () => {
    inputEl.value = '';
    outputEl.value = '';
    refreshMeta();
    clearStatusBanner(statusEl);
    paramsWrap.hidden = true;
    paramsBody.replaceChildren();
    inputEl.focus();
  });

  refreshMeta();
}
