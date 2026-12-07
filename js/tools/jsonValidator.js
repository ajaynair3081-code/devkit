import {
  clearStatusBanner,
  copyToClipboard,
  formatBytes,
  setStatusBanner,
  updateTextMeta
} from '../utils/dom.js';
import { extractJsonErrorDetails, validateNonEmpty } from '../utils/validators.js';

const VALID_SAMPLE = `{
  "service": "devkit",
  "status": "operational",
  "features": ["format", "validate", "encode"],
  "limits": {
    "maxPayloadMB": 5,
    "offlineReady": true
  }
}`;

const INVALID_SAMPLE = `{
  "service": "devkit",
  "features": ["format", "validate",],
  "offlineReady": true
}`;

/**
 * Computes root type, total keys/items, and max nesting depth for parsed JSON.
 * @param {unknown} root
 * @returns {{ rootType: string, keyCount: number, itemCount: number, maxDepth: number }}
 */
function inspectJsonStructure(root) {
  let keyCount = 0;
  let itemCount = 0;
  let maxDepth = 0;

  const walk = (node, depth) => {
    if (depth > maxDepth) {
      maxDepth = depth;
    }
    if (Array.isArray(node)) {
      itemCount += node.length;
      for (const child of node) {
        walk(child, depth + 1);
      }
    } else if (node !== null && typeof node === 'object') {
      const keys = Object.keys(node);
      keyCount += keys.length;
      for (const key of keys) {
        walk(node[key], depth + 1);
      }
    }
  };

  walk(root, 1);

  let rootType = typeof root;
  if (root === null) rootType = 'null';
  else if (Array.isArray(root)) rootType = 'array';

  return { rootType, keyCount, itemCount, maxDepth };
}

/**
 * Renders structure stat chips safely using DOM nodes and textContent.
 * @param {HTMLElement} container
 * @param {Array<{ label: string, value: string }>} items
 */
function renderStats(container, items) {
  container.replaceChildren();
  for (const item of items) {
    const chip = document.createElement('span');
    chip.className = 'stat-chip';

    const labelNode = document.createTextNode(`${item.label}: `);
    const valueEl = document.createElement('strong');
    valueEl.textContent = item.value;

    chip.append(labelNode, valueEl);
    container.appendChild(chip);
  }
  container.hidden = false;
}

/**
 * Initializes the JSON Validator tool.
 */
export function initJsonValidator() {
  const inputEl = document.getElementById('jv-input');
  const validateBtn = document.getElementById('jv-validate-btn');
  const liveToggle = document.getElementById('jv-live-toggle');
  const validSampleBtn = document.getElementById('jv-sample-valid-btn');
  const invalidSampleBtn = document.getElementById('jv-sample-invalid-btn');
  const copyBtn = document.getElementById('jv-copy-btn');
  const clearBtn = document.getElementById('jv-clear-btn');
  const statusEl = document.getElementById('jv-status');
  const statsEl = document.getElementById('jv-stats');
  const metaEl = document.getElementById('jv-input-meta');

  if (!inputEl) return;

  const hideStats = () => {
    statsEl.hidden = true;
    statsEl.replaceChildren();
  };

  const runValidation = ({ allowEmptyQuiet = false } = {}) => {
    const raw = inputEl.value;
    updateTextMeta(metaEl, raw);

    const check = validateNonEmpty(raw, 'JSON input');
    if (!check.valid) {
      hideStats();
      if (allowEmptyQuiet) {
        clearStatusBanner(statusEl);
      } else {
        setStatusBanner(statusEl, 'error', check.message);
      }
      return;
    }

    try {
      const parsed = JSON.parse(raw);
      const info = inspectJsonStructure(parsed);
      const byteSize = new TextEncoder().encode(raw).length;

      setStatusBanner(statusEl, 'success', 'Valid JSON — syntax conforms to RFC 8259.');
      renderStats(statsEl, [
        { label: 'Root', value: info.rootType },
        { label: 'Object Keys', value: String(info.keyCount) },
        { label: 'Array Items', value: String(info.itemCount) },
        { label: 'Max Depth', value: String(info.maxDepth) },
        { label: 'Size', value: formatBytes(byteSize) }
      ]);
    } catch (err) {
      hideStats();
      const details = extractJsonErrorDetails(err, raw);
      setStatusBanner(statusEl, 'error', details.summary);
    }
  };

  validateBtn.addEventListener('click', () => runValidation({ allowEmptyQuiet: false }));

  inputEl.addEventListener('input', () => {
    updateTextMeta(metaEl, inputEl.value);
    if (liveToggle.checked) {
      runValidation({ allowEmptyQuiet: true });
    } else {
      clearStatusBanner(statusEl);
      hideStats();
    }
  });

  validSampleBtn.addEventListener('click', () => {
    inputEl.value = VALID_SAMPLE;
    runValidation();
  });

  invalidSampleBtn.addEventListener('click', () => {
    inputEl.value = INVALID_SAMPLE;
    runValidation();
  });

  copyBtn.addEventListener('click', () => {
    copyToClipboard(inputEl.value, 'JSON input');
  });

  clearBtn.addEventListener('click', () => {
    inputEl.value = '';
    updateTextMeta(metaEl, '');
    clearStatusBanner(statusEl);
    hideStats();
    inputEl.focus();
  });

  updateTextMeta(metaEl, inputEl.value);
}
