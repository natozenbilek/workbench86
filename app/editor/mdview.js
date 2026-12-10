// ============================================================
// workbench86 Markdown view: a .md file shown read-only, as a document
// ============================================================
// A .md tab shows its text through app/render/markdown.js instead of the code
// editor, read-only. A bar under the tabs has "Edit as text", which turns it
// back into the editor, "Preview", which shows the document again, and "Keep
// beside the code", which pins the file in a pane to the right of the editor so
// an assignment (odev.md) stays in view while its .asm is open. A .md file is
// never assembled.
// Every other file type works as before: this file only acts on .md tabs and on
// the pinned pane, which exist only once a .md file is open.

const mdMode = new Map();          // tab key -> 'text' while the editor is shown instead of the preview
let mdPinned = null;               // the .md file kept beside the code

function mdIsKey(key) { return !!key && /\.md$/i.test(key); }

// The document. Should the reader ever fail, the text shows as it is.
function mdBody(text) {
  try {
    return renderMarkdown(text);
  } catch (e) {
    console.error('workbench86: the Markdown view failed:', e);
    return `<pre class="md-code"><code>${mdEsc(text)}</code></pre>`;
  }
}

function mdEl(id, cls, parent, before) {
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement('div');
    el.id = id;
    el.className = cls;
    parent.insertBefore(el, before || null);
  }
  return el;
}

// Brings the editor area in line with the active tab: the preview of a .md
// tab, its text, or the code, with the pinned .md beside it. Never throws: a
// failure here must not stop a tab from opening.
function mdSync() {
  try { mdSyncNow(); } catch (e) { console.error('workbench86: the Markdown view failed:', e); }
}
function mdSyncNow() {
  let ew = document.querySelector('.ew'), ed = document.getElementById('ed');
  if (!ew || !ed) return;
  let key = typeof activeTabKey !== 'undefined' ? activeTabKey : null;
  // An empty .md (a new file) opens as text, ready to write in.
  if (mdIsKey(key) && !mdMode.has(key) && !ed.value.trim()) mdMode.set(key, 'text');
  let isMd = mdIsKey(key), preview = isMd && mdMode.get(key) !== 'text';
  let view = document.getElementById('mdView'), bar = document.getElementById('mdBar');
  if (isMd || view) {
    ew.classList.toggle('md-mode', preview);
    ed.readOnly = preview;
    if (preview && document.activeElement === ed) ed.blur();
  }
  if (bar) bar.hidden = !isMd;
  if (view) view.hidden = !preview;
  if (isMd) {
    let crumb = document.getElementById('breadcrumb');
    bar = mdEl('mdBar', 'md-bar', crumb ? crumb.parentNode : ew.parentNode, crumb ? crumb.nextSibling : ew);
    bar.hidden = false;
    bar.innerHTML = mdBarButtons(key, preview);
    if (preview) {
      view = mdEl('mdView', 'md-view', ew);
      view.hidden = false;
      view.innerHTML = `<div class="md-body">${mdBody(ed.value)}</div>`;
    }
  }
  let side = document.getElementById('mdSide');
  if (mdPinned && key && key !== mdPinned) {
    side = mdEl('mdSide', 'md-side', ew);
    side.hidden = false;
    let label = typeof fileDisplayName === 'function' ? fileDisplayName(mdPinned) : mdPinned;
    side.innerHTML = `<div class="md-side-head"><span>${mdEsc(label)}</span>` +
      '<button type="button" class="b b-out" data-md="unpin" title="Stop showing it beside the code" aria-label="Stop showing it beside the code">×</button></div>' +
      `<div class="md-body">${mdBody(getFileContent(mdPinned))}</div>`;
  } else if (side) side.hidden = true;
}

function mdBarButtons(key, preview) {
  let pin = mdPinned === key;
  return `<button type="button" class="b b-out" data-md="${preview ? 'text' : 'preview'}">${preview ? 'Edit as text' : 'Preview'}</button>` +
    `<button type="button" class="b b-out${pin ? ' active' : ''}" data-md="pin" title="Show this file to the right of the code while another tab is open">${pin ? 'Kept beside the code' : 'Keep beside the code'}</button>`;
}

document.addEventListener('click', function(e) {
  let b = e.target.closest && e.target.closest('[data-md]');
  if (!b) return;
  let key = activeTabKey, act = b.dataset.md;
  if (act === 'text') { mdMode.set(key, 'text'); mdSync(); document.getElementById('ed').focus(); }
  else if (act === 'preview') { syncActiveTab(); mdMode.delete(key); mdSync(); }
  else if (act === 'pin') { mdPinned = mdPinned === key ? null : key; mdSync(); }
  else if (act === 'unpin') { mdPinned = null; mdSync(); }
});

// Hooks: every tab change goes through showTab or showNoTab (app/files/core.js),
// and a text that changes outside the editor (a bound folder, another browser
// tab) through setFileText (app/files/sync.js).
const showTabMd = showTab;
showTab = function() {
  let r = showTabMd.apply(this, arguments);
  mdSync();
  if (typeof tabViewBack === 'function') tabViewBack();   // the tab's own view, now that the editor shows (app/editor/features.js)
  return r;
};
const showNoTabMd = showNoTab;
showNoTab = function() { let r = showNoTabMd.apply(this, arguments); mdSync(); return r; };
if (typeof setFileText === 'function') {
  const setFileTextMd = setFileText;
  setFileText = function(f) {
    let r = setFileTextMd.apply(this, arguments);
    if (f && (mdIsKey(f.name) && f.name === activeTabKey || f.name === mdPinned)) mdSync();
    return r;
  };
}

// A .md file is read, not assembled: Assemble, Ctrl+Enter, the palette and Reset
// all reach doAssemble, which would otherwise answer with the message for a C
// or Python tab.
const doAssembleMd = doAssemble;
doAssemble = function() {
  if (mdIsKey(activeTabKey)) {
    sLog('This is a Markdown file: it is read, not assembled. Open the .asm tab to assemble.', 1);
    return false;
  }
  return doAssembleMd.apply(this, arguments);
};
