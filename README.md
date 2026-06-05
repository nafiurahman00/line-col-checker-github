# GitHub Line/Col Checker

A tiny browser extension that shows a small tooltip with **`Ln <line>, Col <col>`**
while you hover over the code on GitHub file pages. The column is the character
offset within that line (1-based by default: the first character is column 1).

It only triggers over the actual code text — not over the line-number gutter or
anything else on the page.

## How it works

GitHub's modern code view renders the file into a single transparent overlay
`<textarea id="read-only-cursor-text-area">` that contains the **entire file
text** (it's what drives selection and copy). The extension:

1. On mouse move, calls `document.caretPositionFromPoint(x, y)`.
2. When the caret resolves to that textarea, it reads the character **offset**
   into the textarea's value.
3. It maps that offset to a **line** (binary search over a cached list of every
   line-start offset) and a **column** (`offset − lineStart`).

The line-start index is built once per file and only rebuilt when you navigate
to a different file, so each hover is cheap even on very large files.

For the **classic** blob table view (older pages and diffs) there is no such
textarea, so it falls back to resolving the caret inside a code cell with
`id="LCxxx"` and measuring the column with a DOM `Range`.

## Install (Chrome / Edge / Brave)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Turn on **Developer mode** (top-right).
3. Click **Load unpacked**.
4. Select this folder (`line-col-checker-github`).
5. Open any GitHub file and hover over the code.

After editing any file in this folder, click the **reload** (↻) icon on the
extension card and refresh the GitHub tab.

## Install (Firefox)

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…**.
3. Select the `manifest.json` in this folder.

(Temporary add-ons are removed when Firefox restarts.)

## Options

Click the extension's toolbar icon to open the popup and flip the
**0-based columns** toggle. The choice is saved (via `chrome.storage`) and
applies live to open GitHub tabs — no reload needed. Default is 1-based.

## Notes

- The column counts rendered characters from the start of the line, including
  leading indentation.
- A tab counts as **one** character (not a visual tab width), matching how code
  editors report column.

## Files

- `manifest.json` — extension manifest (Manifest V3).
- `content.js` — all the logic (caret resolution, line/column math, tooltip).
- `styles.css` — tooltip styling.
- `popup.html` / `popup.js` — toolbar popup with the 0-based columns toggle.
