/**
 * Shared DOM, Clipboard, and Status Banner utilities.
 * All dynamic user-facing strings are written exclusively via textContent.
 */

let toastTimer = null;

/**
 * Displays a brief accessible toast notification.
 * @param {string} message
 * @param {'success' | 'error' | 'info'} [variant='info']
 */
export function showToast(message, variant = 'info') {
  const toast = document.getElementById('toast');
  if (!toast) return;

  toast.textContent = message;
  toast.className = 'toast is-visible';
  if (variant === 'success') {
    toast.classList.add('toast--success');
  } else if (variant === 'error') {
    toast.classList.add('toast--error');
  }

  if (toastTimer !== null) {
    window.clearTimeout(toastTimer);
  }
  toastTimer = window.setTimeout(() => {
    toast.classList.remove('is-visible');
    toastTimer = null;
  }, 2400);
}

/**
 * Copies text to the system clipboard with a fallback for restricted contexts.
 * @param {string} text
 * @param {string} [label='Output']
 * @returns {Promise<boolean>}
 */
export async function copyToClipboard(text, label = 'Output') {
  if (!text) {
    showToast(`Nothing to copy — ${label.toLowerCase()} is empty.`, 'error');
    return false;
  }

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const helper = document.createElement('textarea');
      helper.value = text;
      helper.setAttribute('readonly', '');
      helper.style.position = 'fixed';
      helper.style.top = '-9999px';
      helper.style.opacity = '0';
      document.body.appendChild(helper);
      helper.select();
      const succeeded = document.execCommand('copy');
      document.body.removeChild(helper);
      if (!succeeded) {
        throw new Error('Copy command was rejected.');
      }
    }
    showToast(`${label} copied to clipboard.`, 'success');
    return true;
  } catch {
    showToast('Unable to access clipboard. Please copy manually.', 'error');
    return false;
  }
}

/**
 * Updates a status banner safely using textContent.
 * @param {HTMLElement | null} banner
 * @param {'success' | 'error' | 'warning'} type
 * @param {string} message
 */
export function setStatusBanner(banner, type, message) {
  if (!banner) return;
  banner.className = `status-banner status-banner--${type}`;
  banner.textContent = message;
  banner.hidden = false;
}

/**
 * Hides and clears a status banner.
 * @param {HTMLElement | null} banner
 */
export function clearStatusBanner(banner) {
  if (!banner) return;
  banner.hidden = true;
  banner.textContent = '';
  banner.className = 'status-banner';
}

/**
 * Formats a UTF-8 byte count into a human-readable string.
 * @param {number} bytes
 * @returns {string}
 */
export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Updates a character/byte counter element for a text value.
 * @param {HTMLElement | null} counterEl
 * @param {string} text
 */
export function updateTextMeta(counterEl, text) {
  if (!counterEl) return;
  const byteLength = new TextEncoder().encode(text).length;
  counterEl.textContent = `${text.length} chars · ${formatBytes(byteLength)}`;
}
