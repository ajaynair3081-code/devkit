import {
  clearStatusBanner,
  copyToClipboard,
  setStatusBanner,
  updateTextMeta
} from '../utils/dom.js';
import { extractJsonErrorDetails, validateNonEmpty } from '../utils/validators.js';

const SAMPLE_JSON = JSON.stringify(
  {
    project: 'DEVKIT',
    version: '1.0.0',
    clientSideOnly: true,
    tools: ['json-formatter', 'json-validator', 'uuid', 'base64', 'url', 'password'],
    author: { role: 'Developer', theme: 'dark' }
  },
  null,
  0
);

/**
 * Recursively sorts plain object keys while preserving array order.
 * @param {unknown} value
 * @returns {unknown}
 */
function sortJsonKeys(value) {
  if (Array.isArray(value)) {
    return value.map(sortJsonKeys);
  }
  if (value !== null && typeof value === 'object') {
    const sorted = {};
    for (const key of Object.keys(value).sort((a, b) => a.localeCompare(b))) {
      sorted[key] = sortJsonKeys(value[key]);
    }
    return sorted;
  }
  return value;
}

/**
 * Initializes the JSON Formatter tool.
 */
export function initJsonFormatter() {
  const inputEl = document.getElementById('jf-input');
  const outputEl = document.getElementById('jf-output');
  const indentEl = document.getElementById('jf-indent');
  const sortKeysEl = document.getElementById('jf-sort-keys');
  const formatBtn = document.getElementById('jf-format-btn');
  const minifyBtn = document.getElementById('jf-minify-btn');
  const sampleBtn = document.getElementById('jf-sample-btn');
  const copyBtn = document.getElementById('jf-copy-btn');
  const clearBtn = document.getElementById('jf-clear-btn');
  const statusEl = document.getElementById('jf-status');
  const inputMetaEl = document.getElementById('jf-input-meta');
  const outputMetaEl = document.getElementById('jf-output-meta');

  if (!inputEl || !outputEl) return;

  const refreshMeta = () => {
    updateTextMeta(inputMetaEl, inputEl.value);
    updateTextMeta(outputMetaEl, outputEl.value);
  };

  const transformJson = (minify) => {
    const raw = inputEl.value;
    const check = validateNonEmpty(raw, 'JSON input');
    if (!check.valid) {
      outputEl.value = '';
      refreshMeta();
      setStatusBanner(statusEl, 'error', check.message);
      return;
    }

    try {
      let parsed = JSON.parse(raw);
      if (sortKeysEl.checked) {
        parsed = sortJsonKeys(parsed);
      }

      let indent = 0;
      if (!minify) {
        indent = indentEl.value === 'tab' ? '\t' : Number.parseInt(indentEl.value, 10) || 2;
      }

      outputEl.value = JSON.stringify(parsed, null, indent);
      refreshMeta();
      setStatusBanner(
        statusEl,
        'success',
        minify ? 'JSON minified successfully.' : 'JSON formatted successfully.'
      );
    } catch (err) {
      outputEl.value = '';
      refreshMeta();
      const details = extractJsonErrorDetails(err, raw);
      setStatusBanner(statusEl, 'error', details.summary);
    }
  };

  formatBtn.addEventListener('click', () => transformJson(false));
  minifyBtn.addEventListener('click', () => transformJson(true));

  inputEl.addEventListener('input', () => {
    refreshMeta();
    clearStatusBanner(statusEl);
  });

  sampleBtn.addEventListener('click', () => {
    inputEl.value = SAMPLE_JSON;
    refreshMeta();
    transformJson(false);
  });

  copyBtn.addEventListener('click', () => {
    copyToClipboard(outputEl.value, 'Formatted JSON');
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
