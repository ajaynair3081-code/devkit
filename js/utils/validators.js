/**
 * Input validation and error formatting helpers.
 */

/**
 * Checks whether a string has non-whitespace content.
 * @param {string} value
 * @param {string} [label='Input']
 * @returns {{ valid: boolean, message: string }}
 */
export function validateNonEmpty(value, label = 'Input') {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return {
      valid: false,
      message: `${label} is empty. Please enter or paste content to process.`
    };
  }
  return { valid: true, message: '' };
}

/**
 * Clamps a numeric input into an inclusive integer range.
 * @param {string | number} rawValue
 * @param {number} min
 * @param {number} max
 * @param {number} fallback
 * @returns {number}
 */
export function clampInteger(rawValue, min, max, fallback) {
  const parsed = Number.parseInt(String(rawValue), 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

/**
 * Computes 1-based line and column from a 0-based string index.
 * @param {string} text
 * @param {number} index
 * @returns {{ line: number, column: number }}
 */
export function getLineAndColumn(text, index) {
  const safeIndex = Math.max(0, Math.min(index, text.length));
  const slice = text.slice(0, safeIndex);
  const lines = slice.split('\n');
  return {
    line: lines.length,
    column: lines[lines.length - 1].length + 1
  };
}

/**
 * Locates the 0-based index of the first RFC 8259 syntax violation when a JS engine
 * error message omits position/line coordinates (e.g. newer V8 versions).
 * @param {string} src
 * @returns {number | null}
 */
function findJsonErrorIndex(src) {
  let i = 0;
  const len = src.length;

  const skipWs = () => {
    while (i < len) {
      const ch = src[i];
      if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
        i++;
      } else {
        break;
      }
    }
  };

  const parseString = () => {
    if (src[i] !== '"') return false;
    i++;
    while (i < len) {
      const ch = src[i];
      if (ch === '"') {
        i++;
        return true;
      }
      if (ch === '\\') {
        i++;
        if (i >= len) return false;
        const esc = src[i];
        if ('"\\/bfnrt'.includes(esc)) {
          i++;
        } else if (esc === 'u') {
          const hexRe = /[0-9a-fA-F]{4}/y;
          hexRe.lastIndex = i + 1;
          if (!hexRe.test(src)) return false;
          i += 5;
        } else {
          return false;
        }
      } else if (src.charCodeAt(i) < 0x20) {
        return false;
      } else {
        i++;
      }
    }
    return false;
  };

  const numberRe = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
  const parseNumber = () => {
    numberRe.lastIndex = i;
    const match = numberRe.exec(src);
    if (!match) return false;
    i = numberRe.lastIndex;
    return true;
  };

  const parseValue = () => {
    skipWs();
    if (i >= len) return false;
    const ch = src[i];

    if (ch === '"') return parseString();
    if (ch === '-' || (ch >= '0' && ch <= '9')) return parseNumber();
    if (src.startsWith('true', i)) {
      i += 4;
      return true;
    }
    if (src.startsWith('false', i)) {
      i += 5;
      return true;
    }
    if (src.startsWith('null', i)) {
      i += 4;
      return true;
    }

    if (ch === '[') {
      i++;
      skipWs();
      if (i < len && src[i] === ']') {
        i++;
        return true;
      }
      while (true) {
        if (!parseValue()) return false;
        skipWs();
        if (i >= len) return false;
        if (src[i] === ']') {
          i++;
          return true;
        }
        if (src[i] !== ',') return false;
        i++;
      }
    }

    if (ch === '{') {
      i++;
      skipWs();
      if (i < len && src[i] === '}') {
        i++;
        return true;
      }
      while (true) {
        skipWs();
        if (!parseString()) return false;
        skipWs();
        if (i >= len || src[i] !== ':') return false;
        i++;
        if (!parseValue()) return false;
        skipWs();
        if (i >= len) return false;
        if (src[i] === '}') {
          i++;
          return true;
        }
        if (src[i] !== ',') return false;
        i++;
      }
    }

    return false;
  };

  try {
    if (!parseValue()) return Math.min(i, len);
    skipWs();
    if (i < len) return i;
    return null;
  } catch {
    return Math.min(i, len);
  }
}

/**
 * Extracts a helpful, human-readable JSON parse error description with line, column, and snippet.
 * @param {unknown} err
 * @param {string} rawInput
 * @returns {{ summary: string, line: number | null, column: number | null }}
 */
export function extractJsonErrorDetails(err, rawInput) {
  const rawMessage = err instanceof Error ? err.message : 'Invalid JSON syntax.';

  let line = null;
  let column = null;

  const lineColMatch = rawMessage.match(/line\s+(\d+)\s+column\s+(\d+)/i);
  if (lineColMatch) {
    line = Number.parseInt(lineColMatch[1], 10);
    column = Number.parseInt(lineColMatch[2], 10);
  } else {
    const posMatch = rawMessage.match(/position\s+(\d+)/i);
    const pos = posMatch ? Number.parseInt(posMatch[1], 10) : findJsonErrorIndex(rawInput);
    if (pos !== null) {
      const computed = getLineAndColumn(rawInput, pos);
      line = computed.line;
      column = computed.column;
    }
  }

  let summary = `Invalid JSON: ${rawMessage}`;
  if (line !== null && column !== null) {
    const lines = rawInput.split('\n');
    const targetLine = lines[line - 1] ?? '';
    const pointerPad = ' '.repeat(Math.max(0, Math.min(column - 1, targetLine.length)));
    summary += `\nLocation: Line ${line}, Column ${column}`;
    if (targetLine.length > 0 && targetLine.length <= 160) {
      summary += `\n\n${line} | ${targetLine}\n${' '.repeat(String(line).length)} | ${pointerPad}^`;
    }
  }

  return { summary, line, column };
}
