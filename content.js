// GitHub Line/Col Checker
// Shows a tooltip with the line number and column (character offset) of the
// character under the mouse cursor while hovering over code on GitHub.
//
// GitHub's modern code view renders the file into a single overlay
// <textarea id="read-only-cursor-text-area"> that holds the entire file text.
// caretPositionFromPoint() resolves to that textarea and gives the character
// offset into its value, from which we derive line + column directly.
//
// The classic blob table view (older pages, diffs) has no such textarea, so we
// fall back to resolving the caret inside a code cell with id="LCxxx".

(() => {
  "use strict";

  const TEXTAREA_ID = "read-only-cursor-text-area";

  // Column numbering base, controlled by the popup toggle and persisted in
  // chrome.storage. 1 = 1-based (first character is column 1, the default and
  // editor convention); 0 = 0-based (first character is column 0).
  let COL_BASE = 1;

  if (chrome.storage && chrome.storage.local) {
    chrome.storage.local.get({ zeroBased: false }, (cfg) => {
      COL_BASE = cfg.zeroBased ? 0 : 1;
    });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes.zeroBased) {
        COL_BASE = changes.zeroBased.newValue ? 0 : 1;
      }
    });
  }

  // ---- Tooltip element -----------------------------------------------------
  const tip = document.createElement("div");
  tip.id = "glc-tooltip";
  tip.setAttribute("aria-hidden", "true");
  document.documentElement.appendChild(tip);

  let visible = false;
  function showTip(text, x, y) {
    tip.textContent = text;
    let left = x + 14;
    let top = y + 18;
    const rect = tip.getBoundingClientRect();
    if (left + rect.width > window.innerWidth) left = x - rect.width - 14;
    if (top + rect.height > window.innerHeight) top = y - rect.height - 18;
    tip.style.left = left + "px";
    tip.style.top = top + "px";
    if (!visible) {
      tip.classList.add("glc-visible");
      visible = true;
    }
  }
  function hideTip() {
    if (visible) {
      tip.classList.remove("glc-visible");
      visible = false;
    }
  }

  // ---- Caret resolution ----------------------------------------------------
  function caretFromPoint(x, y) {
    if (document.caretPositionFromPoint) {
      const p = document.caretPositionFromPoint(x, y);
      if (!p || !p.offsetNode) return null;
      return { node: p.offsetNode, offset: p.offset };
    }
    if (document.caretRangeFromPoint) {
      const r = document.caretRangeFromPoint(x, y);
      if (!r) return null;
      return { node: r.startContainer, offset: r.startOffset };
    }
    return null;
  }

  // ---- New view: line-start index over the textarea value ------------------
  // Cache the offsets of every line start so we can map a character offset to
  // a line/column with a binary search. Rebuilt only when the file changes.
  let cachedTa = null;
  let cachedLen = -1;
  let lineStarts = null;

  function ensureIndex(ta) {
    if (ta === cachedTa && ta.value.length === cachedLen) return;
    cachedTa = ta;
    cachedLen = ta.value.length;
    const v = ta.value;
    const starts = [0];
    for (let i = 0; i < v.length; i++) {
      if (v.charCodeAt(i) === 10 /* \n */) starts.push(i + 1);
    }
    lineStarts = starts;
  }

  function lineColFromOffset(offset) {
    let lo = 0;
    let hi = lineStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStarts[mid] <= offset) lo = mid;
      else hi = mid - 1;
    }
    return { line: lo + 1, col: offset - lineStarts[lo] + COL_BASE };
  }

  // ---- Classic view: caret inside a code cell with id="LCxxx" --------------
  function classicLineCol(node, offset) {
    let el = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
    while (el && el !== document.body) {
      if (el.id && /^LC\d+$/.test(el.id)) {
        const range = document.createRange();
        range.setStart(el, 0);
        range.setEnd(node, offset);
        return { line: parseInt(el.id.slice(2), 10), col: range.toString().length + COL_BASE };
      }
      el = el.parentElement;
    }
    return null;
  }

  // ---- Mouse handling ------------------------------------------------------
  let pending = null;

  function measure(e) {
    if (e.buttons) {
      hideTip(); // don't interfere while selecting text
      return;
    }

    const caret = caretFromPoint(e.clientX, e.clientY);
    if (!caret) {
      hideTip();
      return;
    }

    let result = null;
    const node = caret.node;
    if (node.nodeName === "TEXTAREA" && node.id === TEXTAREA_ID) {
      ensureIndex(node);
      result = lineColFromOffset(caret.offset);
    } else {
      result = classicLineCol(node, caret.offset);
    }

    if (!result) {
      hideTip();
      return;
    }

    showTip(`Ln ${result.line}, Col ${result.col}`, e.clientX, e.clientY);
  }

  function onMove(e) {
    pending = e;
    requestAnimationFrame(() => {
      if (pending) {
        const ev = pending;
        pending = null;
        measure(ev);
      }
    });
  }

  document.addEventListener("mousemove", onMove, { passive: true });
  document.addEventListener("mouseleave", hideTip, { passive: true });
  document.addEventListener("scroll", hideTip, { passive: true, capture: true });
})();
