# DEVKIT

A modern, privacy-first developer utility suite built with **HTML5**, **CSS3**, and **Vanilla JavaScript**. Every tool runs 100% locally in your browser with zero external APIs, zero tracking, and zero build dependencies—making it ready to deploy directly on **GitHub Pages**.

## Features & Included Tools

1. **JSON Formatter**
   - Pretty-print JSON with `2 spaces`, `4 spaces`, or `Tab` indentation
   - Minify JSON into compact single-line output
   - Optional recursive key sorting (`Sort keys`)
   - Sample payload loader, character/byte counters, copy output, and clear controls
   - Detailed syntax error reporting with line/column pointers

2. **JSON Validator**
   - Strict RFC 8259 syntax checking via `JSON.parse()`
   - Optional live validation as you type
   - Structural summary (root type, object key count, array item count, max nesting depth, byte size)
   - Valid/invalid sample inputs and exact error location context

3. **UUID v4 Generator**
   - Cryptographically secure RFC 4122 version 4 UUIDs via `crypto.randomUUID()` / `crypto.getRandomValues()`
   - Bulk generation (`1` to `50` UUIDs at once)
   - Formatting toggles: Uppercase, Remove hyphens, and URN prefix (`urn:uuid:`)
   - Individual copy, Copy All, and Clear actions

4. **Base64 Encoder / Decoder**
   - Full UTF-8 support (including emojis and multi-byte Unicode text) via `TextEncoder` / `TextDecoder`
   - Optional URL-safe Base64 alphabet (`-` / `_` without padding)
   - Input validation for malformed Base64 strings and invalid UTF-8 byte sequences
   - Swap, Copy Output, and Clear actions

5. **URL Encoder / Decoder**
   - Supports both `encodeURIComponent` / `decodeURIComponent` and full URI `encodeURI` / `decodeURI`
   - Optional form `+` space handling
   - Automatic query parameter breakdown table when URLs or query strings are detected
   - Clear error messages on malformed `%` escape sequences

6. **Password Generator**
   - Cryptographically secure randomness using `crypto.getRandomValues()` with rejection sampling (no modulo bias)
   - Configurable length (`8` to `128` characters)
   - Character set toggles: Uppercase, Lowercase, Numbers, Symbols, and Exclude Ambiguous (`0, O, I, l, 1`)
   - Guarantees at least one character from each selected character class
   - Real-time bit entropy calculation and visual strength meter

## Security & Privacy Architecture

- **100% Client-Side Execution:** No `fetch()` or `XMLHttpRequest` calls; user input never leaves the browser.
- **No `eval()`:** All JSON parsing uses native `JSON.parse()`.
- **XSS-Safe DOM Updates:** User-provided strings and error messages are rendered exclusively with `textContent` (never `innerHTML`).
- **CSPRNG Security:** Passwords and UUIDs rely strictly on the browser's Web Crypto API (`window.crypto`).

## Folder Structure

```text
DEV/
├── index.html                  # Semantic HTML5 shell, navigation, and tool panels
├── .nojekyll                   # Disables Jekyll processing on GitHub Pages
├── README.md                   # Project documentation
├── css/
│   ├── variables.css           # Design tokens (colors, typography, spacing, motion)
│   ├── base.css                # Reset, accessibility helpers, scrollbars, animations
│   ├── layout.css              # Responsive sidebar + workspace layout
│   └── components.css          # Tool cards, editors, buttons, banners, meters, toasts
└── js/
    ├── app.js                  # Hash router, mobile drawer, and tool initialization
    ├── utils/
    │   ├── dom.js              # Safe textContent banners, clipboard helper, toast, byte counters
    │   └── validators.js       # Non-empty validation, integer clamping, JSON error pointers
    └── tools/
        ├── jsonFormatter.js    # Tool 1: JSON Formatter
        ├── jsonValidator.js    # Tool 2: JSON Validator
        ├── uuidGenerator.js    # Tool 3: UUID v4 Generator
        ├── base64Tool.js       # Tool 4: Base64 Encoder / Decoder
        ├── urlTool.js          # Tool 5: URL Encoder / Decoder
        └── passwordGenerator.js# Tool 6: Password Generator
```

## How to Run Locally

Because DEVKIT uses native ES Modules (`<script type="module">`), serve the directory over a local HTTP server rather than opening `index.html` via `file://`:

### Option 1: Python (built-in)
```bash
python -m http.server 8080
```
Then open `http://localhost:8080` in your browser.

### Option 2: VS Code Live Server
Open the project folder in VS Code and click **Go Live** using the Live Server extension.

## Deploying to GitHub Pages

1. Push this repository to GitHub.
2. Go to **Settings -> Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select your main branch (e.g., `main`) and `/ (root)` folder, then click **Save**.
5. Because all asset paths are relative (`./css/...`, `./js/...`) and routing uses URL hashes (`#json-formatter`, etc.), the site works out of the box on both root domains and repository subpaths.
