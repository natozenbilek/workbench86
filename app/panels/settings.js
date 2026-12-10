// ============================================================
// workbench86 Settings: the Settings window, the cards, the views
// ============================================================
// The Settings window has four tabs:
// - General: the theme, the language of How to use, the processor clock.
// - View: the bytes column, with the step's bytes by field under Current
//   instruction (app/panels/stepbytes.js), how the Memory and Stack cards show
//   memory, what a Step wrote (app/panels/stepfx.js), and the cards' first layout.
// - Ports: the MUART port registers of the simulator (app/editor/features.js).
// - Export / Import: the hex dump of the program, and loading one
//   (app/main/editor.js).
// Every choice is remembered by the browser. With nothing chosen the page shows
// what it always showed: no bytes column, the Memory card's 64-byte dump and
// the Stack card's list.
//
// The cards: the registers open at first (Current instruction, General purpose
// and Control registers, the flags with them) and the rest closed; each card's
// header opens and closes it, and the browser remembers what was open. The flags
// were a card of their own; a saved open "Flags" opens Control (cardsSaved286).

// Lasting choices: 'on' for the bytes column, 'program' for the Memory card,
// 'strip' for the Stack card; nothing set is the plain view.
const BYTES_KEY = 'workbench86_bytes_col', MEMVIEW_KEY = 'workbench86_mem_view', STACKVIEW_KEY = 'workbench86_stack_view';
const CARDS_KEY = 'workbench86_cards';
const CARDS_OPEN = ['Current instruction', 'General purpose registers', 'Control registers'];
// Closed cards: their headers in a row at the bottom of the panel (the default),
// or 'inplace', where each card is.
const CARDSTRIP_KEY = 'workbench86_card_strip';
function prefGet286(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }
function prefSet286(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (_) {} }
let viewsHooked = false;          // the hooks below are added the first time a view needs them
let bytesColOn = false;           // the address and bytes column next to the line numbers
let memView286 = 'all';           // the Memory card: 'focus' (what the program has) or 'all' (the dump)
let spLow286 = 0xFFF0, spHigh286 = 0xFFF0, spPrev286 = 0xFFF0, spGen = -1;   // the stack of this run: SS:spLow286 to SS:spHigh286
let bytesSrc286 = null;           // the editor text of the last Assemble that worked
// The choices, read once: with browser storage blocked they still work for the
// visit, they are only not remembered.
let memProgramOn = prefGet286(MEMVIEW_KEY) === 'program', stackStripOn = prefGet286(STACKVIEW_KEY) === 'strip';
let cardStripOn286 = prefGet286(CARDSTRIP_KEY) !== 'inplace';
function memProgram286() { return memProgramOn; }
function stackStrip286() { return stackStripOn; }

function initSettings286() {
  initCards286();
  if (prefGet286(BYTES_KEY) === 'on') setBytesCol286(true);
  memView286 = memProgram286() ? 'focus' : 'all';
  if (memProgram286() || stackStrip286()) hookViews286();
  drawMemViewSel286();
}

// === CARDS ===
// Open at first: the registers. What you open or close is kept, by the card's
// name, and comes back on the next visit. "Open cards as at first" in View
// forgets it.
function cardsSaved286() {
  let v = null;
  try { v = JSON.parse(prefGet286(CARDS_KEY) || 'null'); } catch (_) {}
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;   // anything else: as at first
  // The flags were a card of their own and are in Control now: flags kept open
  // open Control, once, so they do not go out of sight.
  if ('Flags' in v) {
    if (v.Flags) v['Control registers'] = true;
    delete v.Flags;
    prefSet286(CARDS_KEY, JSON.stringify(v));
  }
  return v;
}
let cardsObserver = null;
function applyCards286(saved) {
  document.querySelectorAll('#rpContent .cd[aria-label]').forEach(cd => {
    if (cd.classList.contains('cd-hero')) return;
    let label = cd.getAttribute('aria-label');
    let open = saved && label in saved ? !!saved[label] : CARDS_OPEN.includes(label);
    cd.classList.toggle('collapsed', !open);
    let ch = cd.querySelector('.ch');
    if (ch) ch.setAttribute('aria-expanded', String(open));
  });
  placeCards286();
}
function initCards286() {
  // Each card's place in the panel, so a card that leaves the row of closed
  // cards goes back where it was.
  document.querySelectorAll('#rpContent > .cd').forEach((cd, i) => { cd.dataset.pos = i; });
  applyCards286(cardsSaved286());
  let rp = document.getElementById('rpContent');
  if (!rp || typeof MutationObserver !== 'function') return;
  // A header click, or Collapse/Expand all from the command palette: keep it.
  // Only a card opening or closing counts, not another class on it.
  cardsObserver = new MutationObserver(function(list) {
    list.forEach(m => {   // the header tells a screen reader, whoever opened or closed it
      let cd = m.target, ch = cd.classList && cd.classList.contains('cd') && cd.querySelector(':scope > .ch');
      if (ch) ch.setAttribute('aria-expanded', String(!cd.classList.contains('collapsed')));
    });
    if (!list.some(m => m.target.classList && m.target.classList.contains('cd') && !m.target.classList.contains('cd-hero') &&
        /\bcollapsed\b/.test(m.oldValue || '') !== m.target.classList.contains('collapsed'))) return;
    let saved = {};
    rp.querySelectorAll('.cd[aria-label]').forEach(cd => {
      if (!cd.classList.contains('cd-hero')) saved[cd.getAttribute('aria-label')] = !cd.classList.contains('collapsed');
    });
    prefSet286(CARDS_KEY, JSON.stringify(saved));
    placeCards286();
  });
  cardsObserver.observe(rp, { attributes: true, attributeFilter: ['class'], attributeOldValue: true, subtree: true });
}
function resetCards286() {
  applyCards286(null);
  if (cardsObserver) cardsObserver.takeRecords();   // applying them is no choice of yours
  prefSet286(CARDS_KEY, '');
  if (typeof renderAll === 'function') renderAll();
}

// The closed cards' headers in a row at the bottom of the panel, so the open
// cards stand together at the top; an opened card goes back to its place. With
// "In place" chosen in View, every card stays where it is. The order in the page
// is the order on screen, for Tab and for a screen reader. Only the cards that
// opened or closed move, and the panel and the scroll boxes in the cards (Trace,
// Stack, Memory ...) keep their scroll. A header that had the focus keeps it:
// from the keyboard it is scrolled into view; a card opened with the mouse keeps
// its header under the pointer, as far as the panel can scroll.
let cardPressed286 = null;   // the header under the last mouse press, and where it was
document.addEventListener('pointerdown', function(e) {
  let ch = e.target && e.target.closest ? e.target.closest('#rpContent .cd[data-pos] > .ch') : null;
  cardPressed286 = ch ? { ch, top: ch.getBoundingClientRect().top } : null;
}, true);
function placeCards286() {
  let rp = document.getElementById('rpContent');
  if (!rp) return;
  let strip = document.getElementById('cdStrip');
  if (!strip) {
    strip = document.createElement('div');
    strip.id = 'cdStrip';
    strip.className = 'cd-strip';
    strip.setAttribute('role', 'group');
    strip.setAttribute('aria-label', 'Closed cards');
  }
  let pane = rp.closest('.rp');
  let paneTop = pane ? pane.scrollTop : 0;
  let cards = Array.from(rp.querySelectorAll('.cd[data-pos]')).sort((a, b) => a.dataset.pos - b.dataset.pos);
  let inStrip = cd => cardStripOn286 && cd.classList.contains('collapsed') && !cd.classList.contains('cd-hero');
  let top = cards.filter(cd => !inStrip(cd)), bottom = cards.filter(inStrip);
  let same = (now, want) => now.length === want.length && now.every((el, i) => el === want[i]);
  let inOrder = () => rp.lastElementChild === strip && same(Array.from(rp.children).filter(el => el.matches('.cd[data-pos]')), top) &&
    same(Array.from(strip.children), bottom);
  if (inOrder()) return;
  let focus = document.activeElement, card = focus && focus.closest ? focus.closest('.cd[data-pos]') : null;
  let fromKeys = !!card && focus.matches(':focus-visible');
  let anchor = !fromKeys && cardPressed286 && cardPressed286.ch === focus && !inStrip(card) && card.parentElement === strip ? cardPressed286 : null;
  cardPressed286 = null;
  // A box scrolled inside a card loses its scroll when the card moves.
  let scrolled = list => list.flatMap(cd => Array.from(cd.querySelectorAll('*')).filter(el => el.scrollTop || el.scrollLeft)
    .map(el => [el, el.scrollTop, el.scrollLeft]));
  let moving = cards.filter(cd => cd.parentElement !== (inStrip(cd) ? strip : rp));
  let kept = scrolled(moving);
  // Each card that is in the wrong place goes before the first card there with a
  // later place; the others stay where they are.
  let put = (cd, box, end) => box.insertBefore(cd, Array.from(box.children)
    .find(el => el !== cd && el.matches('.cd[data-pos]') && +el.dataset.pos > +cd.dataset.pos) || end);
  if (rp.lastElementChild !== strip) rp.appendChild(strip);
  moving.forEach(cd => { if (inStrip(cd)) put(cd, strip, null); });
  moving.forEach(cd => { if (!inStrip(cd)) put(cd, rp, strip); });
  if (!inOrder()) {   // not from a card opening or closing: every card in order
    kept = kept.concat(scrolled(cards.filter(cd => !moving.includes(cd))));
    top.forEach(cd => rp.insertBefore(cd, strip));
    bottom.forEach(cd => strip.appendChild(cd));
  }
  kept.forEach(([el, t, l]) => { el.scrollTop = t; el.scrollLeft = l; });
  if (card && document.activeElement !== focus) focus.focus({ preventScroll: true });
  if (pane) pane.scrollTop = paneTop;   // a moved header that had the focus would scroll the panel to the top
  if (pane && anchor) {
    pane.scrollTop += focus.getBoundingClientRect().top - anchor.top;
    if (Math.abs(focus.getBoundingClientRect().top - anchor.top) > focus.offsetHeight) {
      pane.scrollTop = paneTop;   // the panel cannot scroll that far: it stays, with the header in view
      focus.scrollIntoView({ block: 'nearest' });
    }
  } else if (fromKeys && moving.includes(card)) focus.scrollIntoView({ block: 'nearest' });
}
function setCardStrip286(on) {
  cardStripOn286 = !!on;
  prefSet286(CARDSTRIP_KEY, on ? '' : 'inplace');
  placeCards286();
}

// The Memory card's Program / All switch, there while Program is chosen in View.
function drawMemViewSel286() {
  let mem = document.querySelector('#rpContent .cd[aria-label="Memory"]');
  if (!mem) return;
  let on = memProgram286();
  let sel = mem.querySelector('.mem-viewsel');
  if (on && !sel) {
    sel = document.createElement('span');
    sel.className = 'mem-viewsel';
    sel.innerHTML = '<button type="button" class="b" data-v="focus" title="Only the program\'s data, by name, and what it wrote (segment 0080)">Program</button>' +
      '<button type="button" class="b" data-v="all" title="All of memory, 64 bytes at a time">All</button>';
    sel.addEventListener('click', function(e) {
      let b = e.target.closest('button[data-v]');
      if (!b) return;
      memView286 = b.dataset.v;
      drawMemViewSel286();
      renderAll();
    });
    let bar = mem.querySelector('.mem-toolbar');
    if (bar) bar.insertBefore(sel, bar.firstChild);
    let focus = document.createElement('div');
    focus.className = 'mem-focus';
    focus.id = 'memFocus';
    let wrap = mem.querySelector('.mem-view-wrap');
    if (wrap) wrap.parentNode.insertBefore(focus, wrap.nextSibling);
  }
  if (!on) memView286 = 'all';
  if (sel) {
    sel.hidden = !on;
    sel.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.v === memView286));
  }
  mem.classList.toggle('mem-focus-on', on && memView286 === 'focus');
}

// === SETTINGS WINDOW ===
// The keyboard (the focus in and back, Tab, Escape, keys kept out of the
// program's key queue) is app/ui/dialog-keys.js. The window is built once
// (index.html); General and View are drawn again after each choice.
let setTab286 = 'general';
const SET_TABS = [['general', 'General'], ['view', 'View'], ['ports', 'Ports'], ['export', 'Export / Import']];

function openSettings286(tab) {
  let ov = document.getElementById('setOv');
  if (!ov) return;
  if (typeof tab === 'string' && SET_TABS.some(t => t[0] === tab)) setTab286 = tab;
  drawSettings286();
  ov.hidden = false;
  // After app/ui/dialog-keys.js has taken the focus in: onto the chosen tab, also
  // when the focus was in the pane this call hid (the command palette over it).
  Promise.resolve().then(function() {
    let a = document.activeElement, t = ov.querySelector('.set-tab.active');
    if (t && (!a || a === document.body || !ov.contains(a) || !a.getClientRects().length || a.classList.contains('set-tab'))) t.focus();
  });
}
// The board connected or let go: the Ports tab says so, or shows the ports again.
function refreshPortsTab286() {
  let ov = document.getElementById('setOv'), foot = document.getElementById('setPortsFoot');
  if (!ov || ov.hidden || setTab286 !== 'ports') return;
  // Only when the lock changed: a redraw would throw away values typed and not yet written.
  if (foot && foot.hidden === (typeof simLocked === 'function' && simLocked())) return;
  let a = document.activeElement, pane = document.getElementById('setPorts');
  let lost = a && ((foot && foot.contains(a)) || (pane && pane.contains(a)));
  drawSettings286();
  // A port box, Read Current or Write had the focus and is gone or hidden now: the Ports tab takes it.
  if (lost && (!a.isConnected || !a.getClientRects().length)) { let t = ov.querySelector('.set-tab.active'); if (t) t.focus(); }
}
function drawSettings286() {
  let ov = document.getElementById('setOv');
  if (!ov) return;
  ov.querySelectorAll('.set-tab').forEach(b => {
    let on = b.dataset.tab === setTab286;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', String(on));
  });
  ov.querySelectorAll('.set-pane').forEach(p => { p.hidden = p.dataset.pane !== setTab286; });
  if (setTab286 === 'general') {
    document.getElementById('setGeneral').innerHTML =
      setSelect286('theme', 'Theme', 'The Theme item of the ⋮ menu is the same choice',
        [['dark', 'Dark'], ['light', 'Light']], typeof currentTheme !== 'undefined' ? currentTheme : 'dark') +
      setSelect286('howto', 'How to use language', 'The language the How to use page opens in (its TR\u00A0|\u00A0EN switch is the same choice)',
        [['en', 'English'], ['tr', 'Türkçe']], prefGet286('workbench86_howto_lang') === 'tr' ? 'tr' : 'en') +
      setSelect286('clock', 'Processor clock', 'Time is the clock count divided by this clock (the list next to Time is the same choice)',
        (typeof CLOCK_MHZ_CHOICES !== 'undefined' ? CLOCK_MHZ_CHOICES : [8]).map(v => [String(v), v + ' MHz']), String(typeof clockMHz286 !== 'undefined' ? clockMHz286 : 8));
  } else if (setTab286 === 'view') {
    document.getElementById('setView').innerHTML =
      setSelect286('livecheck', 'Check while typing', 'Marks the lines of an .asm file that would not assemble, as you type; F8 goes to the next',
        [['', 'On'], ['off', 'Off']], typeof liveCheck === 'undefined' || liveCheck ? '' : 'off') +
      setSelect286('bytes', 'Bytes column', 'Each line\'s address and bytes by the line numbers, and the last step\'s fields in Current instruction',
        [['', 'Off'], ['on', 'On']], bytesColOn ? 'on' : '') +
      // The card's view and what a Step wrote, in one row, as Cards below, so View still fits.
      '<div class="set-field"><label for="setMemView"><b>Memory card</b><span class="set-sub">The program\'s data: its data by name and the bytes it wrote; buttons on the card switch back. Shown: what each Step wrote, from which registers</span></label>' +
      '<span class="set-ctl">' + setOptions286('memview', 'Memory card', [['', 'All memory (64-byte dump)'], ['program', 'The program\'s data']], memProgram286() ? 'program' : '', 'setMemView') +
      setOptions286('memlink', 'What a Step wrote', [['', 'What a Step wrote: hidden'], ['on', 'What a Step wrote: shown']], typeof memLink286 === 'function' && memLink286() ? 'on' : '') + '</span></div>' +
      setSelect286('stackview', 'Stack card', 'Marked shows four free words below SP, SP itself and the words pushed since the stack started',
        [['', 'Words from SP up'], ['strip', 'Marked: free, SP, pushed']], stackStripOn ? 'strip' : '') +
      // Where closed cards go and the reset, in one row, so View fits a 1366x768 screen at 125%.
      '<div class="set-field"><span><b>Cards</b><span class="set-sub">A closed card\'s header goes in a row at the bottom of the panel, or stays in place. What you open or close is remembered</span></span>' +
      '<span class="set-ctl"><select data-set="cardstrip" aria-label="Closed cards">' +
      [['', 'Closed cards at the bottom'], ['inplace', 'Closed cards in place']].map(([v, t]) => `<option value="${v}"${v === (cardStripOn286 ? '' : 'inplace') ? ' selected' : ''}>${t}</option>`).join('') +
      '</select><button type="button" class="b b-out" data-set="cards">Open cards as at first</button></span></div>';
  } else if (setTab286 === 'ports') {
    if (typeof buildPortsModal === 'function') buildPortsModal();
  } else if (setTab286 === 'export') {
    if (typeof hexMsg === 'function') hexMsg('');
    if (typeof genExportHex === 'function') genExportHex();
  }
}
function setSelect286(key, label, sub, options, value) {
  return `<label class="set-field"><span><b>${label}</b><span class="set-sub">${sub}</span></span>` +
    `<select data-set="${key}">` + options.map(([v, t]) => `<option value="${v}"${v === value ? ' selected' : ''}>${t}</option>`).join('') + '</select></label>';
}
// A select alone, for a row with two controls (no label around it, so it is named).
function setOptions286(key, name, options, value, id) {
  return `<select data-set="${key}" aria-label="${name}"${id ? ` id="${id}"` : ''}>` + options.map(([v, t]) => `<option value="${v}"${v === value ? ' selected' : ''}>${t}</option>`).join('') + '</select>';
}
function closeSettings286() { let ov = document.getElementById('setOv'); if (ov) ov.hidden = true; }
// Draws an open Settings again, after a choice was changed elsewhere (the
// command palette over it); app/ui/dialog-keys.js keeps the focus in it.
function refreshSettings286() { let ov = document.getElementById('setOv'); if (ov && !ov.hidden && (setTab286 === 'general' || setTab286 === 'view')) drawSettings286(); }
if (typeof dialogKeys === 'function') dialogKeys(document.getElementById('setOv'), closeSettings286, '.hd-settings');

document.addEventListener('change', function(e) {
  let t = e.target;
  if (!t.closest || !t.closest('#setOv') || !t.dataset || !t.dataset.set) return;
  let k = t.dataset.set, v = t.value;
  if (k === 'bytes') { prefSet286(BYTES_KEY, v); setBytesCol286(v === 'on'); }
  else if (k === 'memview') { memProgramOn = !!v; prefSet286(MEMVIEW_KEY, v); if (v) hookViews286(); memView286 = v ? 'focus' : 'all'; drawMemViewSel286(); renderAll(); }
  else if (k === 'stackview') { stackStripOn = !!v; prefSet286(STACKVIEW_KEY, v); if (v) hookViews286(); renderAll(); }
  else if (k === 'cardstrip') setCardStrip286(v !== 'inplace');
  else if (k === 'memlink' && typeof setMemLink286 === 'function') setMemLink286(v === 'on');   // app/panels/stepfx.js
  else if (k === 'clock' && typeof setClockMHz === 'function') setClockMHz(v);
  else if (k === 'theme' && typeof applyTheme === 'function') applyTheme(v);
  else if (k === 'livecheck' && typeof setLiveCheck === 'function') setLiveCheck(v !== 'off');   // app/editor/analysis.js
  else if (k === 'howto') prefSet286('workbench86_howto_lang', v === 'tr' ? 'tr' : 'en');   // the How to use page reads the same key (howto/index.html)
  else return;
  // Draw it again, and put the focus back where it was, for the keyboard.
  drawSettings286();
  let back = document.querySelector(`#setOv [data-set="${k}"]`);
  if (back) back.focus();
});
document.addEventListener('click', function(e) {
  let ov = document.getElementById('setOv');
  if (!ov || ov.hidden) return;
  let t = e.target;
  if (t === ov || (t.closest && t.closest('[data-set="close"]'))) { closeSettings286(); return; }
  let tab = t.closest && t.closest('.set-tab');
  if (tab) { setTab286 = tab.dataset.tab; drawSettings286(); tab.focus(); return; }
  if (t.closest && t.closest('[data-set="cards"]')) resetCards286();
});

// === HOOKS (added the first time a view needs them) ===

// The stack of a run starts at SS:FFF0. A push, a pop or a SUB SP for local
// variables moves SP by less than 512 bytes; a larger jump is a MOV SP, and the
// stack then starts again where SP went.
function initStack286() {
  spGen = runGen286; spLow286 = spHigh286 = spPrev286 = SP;
  // The strip or the Program view chosen in the middle of a run: the stack
  // started at FFF0 and reaches down as far as the run wrote below it.
  if (ic > 0 && typeof warnWritten286 !== 'undefined' && SP <= 0xFFF0 && 0xFFF0 - SP <= 0x200) {
    spHigh286 = 0xFFF0;
    let o = 0xFFEF;
    while (o > 0 && warnWritten286[pa(SS, o)] !== 0) o--;
    spLow286 = Math.min(SP, o + 1);
  }
}
function trackStack286() {
  if (spGen !== runGen286) initStack286();
  if (Math.abs(SP - spPrev286) > 0x200) spLow286 = spHigh286 = SP;
  else { if (SP < spLow286) spLow286 = SP; if (SP > spHigh286) spHigh286 = SP; }   // e.g. MOV SP,0FFFEH
  spPrev286 = SP;
}

function hookViews286() {
  if (viewsHooked) return;
  if (typeof renderAll !== 'function' || typeof updLn !== 'function' || typeof execOne !== 'function' ||
      typeof doAssemble !== 'function') return;
  const renderAllViews = renderAll;
  renderAll = function() {
    let r = renderAllViews.apply(this, arguments);
    if (stackStrip286()) renderStackStrip286();
    if (memProgram286() && memView286 === 'focus') renderMemFocus286();
    renderBytesCol286();
    return r;
  };
  const updLnViews = updLn;
  updLn = function() {
    let r = updLnViews.apply(this, arguments);
    renderBytesCol286();
    return r;
  };
  const execOneViews = execOne;
  execOne = function() {
    if (spGen !== runGen286) trackStack286();   // a new run: the stack starts where SP is before its first step
    let r = execOneViews.apply(this, arguments);
    trackStack286();
    return r;
  };
  // Assemble draws the panel before core/cpu/warnings.js knows the new program;
  // draw the Program view again once it does. The bytes column keeps the text it
  // belongs to, so it can show when the editor no longer matches it.
  const doAssembleViews = doAssemble;
  doAssemble = function() {
    let r = doAssembleViews.apply(this, arguments);
    if (r === true) bytesSrc286 = document.getElementById('ed').value;
    if (memProgram286() && memView286 === 'focus') renderMemFocus286();
    renderBytesCol286();
    return r;
  };
  let edEl = document.getElementById('ed');
  if (edEl) edEl.addEventListener('scroll', function() {
    let bc = document.getElementById('bytesCol');
    if (bc) bc.scrollTop = edEl.scrollTop;
  });
  viewsHooked = true;
}

// === BYTES COLUMN ===
// The address and the bytes the last Assemble gave each source line, as the
// listing of the board's assembler shows them. It shows only beside the tab that
// was assembled (followTab, app/editor/features.js), and only once there are
// bytes: on any other tab, PATCALLS.INC (built-in) among them, the last program's
// bytes stood beside lines that are not theirs, and before an Assemble it was an
// empty strip.

function bytesColShown286() {
  if (!bytesColOn || typeof asmOutput === 'undefined' || !asmOutput.length) return false;
  if (typeof followTab === 'undefined' || !followTab || typeof activeTabObj !== 'function') return false;
  let t = activeTabObj();
  return !!t && (t === followTab || t.key === followTab.key);   // the same file opened again after its tab was closed
}

function setBytesCol286(on) {
  bytesColOn = !!on;
  let bc = document.getElementById('bytesCol');
  if (on && !bc) {
    hookViews286();
    let lns = document.getElementById('lns');
    if (!lns) return;
    bc = document.createElement('div');
    bc.className = 'bc';
    bc.id = 'bytesCol';
    bc.setAttribute('aria-hidden', 'true');
    lns.parentNode.insertBefore(bc, lns.nextSibling);
  }
  renderBytesCol286();
}

function renderBytesCol286() {
  let bc = document.getElementById('bytesCol');
  if (!bc) return;
  let show = bytesColShown286();
  if (bc.hidden === show) {
    bc.hidden = !show;
    if (typeof fitScrollReach === 'function') fitScrollReach();   // the editor is wider or narrower now
  }
  if (!show) return;
  // Each row beside the line its source line is on now, as the bar of IP and the
  // breakpoints after an edit (lineNow, app/main/editor.js): a line added since
  // has none, and a line deleted since takes its row away.
  let byLine = new Map();
  for (let it of (typeof asmOutput !== 'undefined' ? asmOutput : [])) {
    let ln = it.ln && typeof lineNow === 'function' ? lineNow(it.ln) : it.ln;
    if (!ln) continue;
    let b = it.bytes ? it.bytes : (it.words || []).flatMap(w => [w & 0xFF, (w >> 8) & 0xFF]);
    let e = byLine.get(ln);
    if (e) e.bytes = e.bytes.concat(b);
    else byLine.set(ln, { addr: it.addr, bytes: b.slice() });
  }
  let n = document.getElementById('ed').value.split('\n').length, h = '';
  for (let i = 1; i <= n; i++) {
    let e = byLine.get(i);
    let t = e ? hex16(e.addr) + '  ' + e.bytes.slice(0, 6).map(hex8).join(' ') + (e.bytes.length > 6 ? ' …' : '') : '';
    h += `<span class="bc-row"${e && e.bytes.length > 6 ? ` title="${e.bytes.length} bytes"` : ''}>${t}</span>`;
  }
  bc.innerHTML = h;
  // Edited since the last Assemble (or another file): the lines may have moved.
  let stale = bytesSrc286 !== null && bytesSrc286 !== document.getElementById('ed').value;
  bc.classList.toggle('bc-stale', stale);
  bc.title = stale ? 'From the last Assemble; the text has changed since. Assemble again to update.' : '';
  if (typeof fitScrollReach === 'function') fitScrollReach();   // as much room at the bottom as the line numbers
  bc.scrollTop = document.getElementById('ed').scrollTop;
}

// === STACK STRIP ===
// The words around SP: free below it, SP itself, and the words pushed since the
// stack started: at 0080:FFF0, where Assemble puts it, or where a MOV SP put it.

function renderStackStrip286() {
  let view = document.getElementById('stkView');
  if (!view) return;
  let top = 0xFFF0, h = '';
  if (typeof runGen286 !== 'undefined' && spGen === runGen286) top = spHigh286;
  for (let i = -4; i < 12; i++) {
    let u = SP + i * 2, a = u & 0xFFFF;          // u unwrapped: past FFFF is outside the stack
    let v = rw(pa(SS, a));
    let cls = 'stk-row', mark = '';
    if (i < 0) { cls += ' stk-free'; mark = 'free'; }
    else if (i === 0) { cls += ' stk-at'; mark = '← SP'; }
    if (i >= 0 && u < top && top - SP <= 0x200) cls += ' stk-pushed';
    else if (i > 0) cls += ' stk-out';
    h += `<div class="${cls}"><span class="stk-addr">${hex16(a)}</span><span class="stk-val${i === 0 ? ' stk-cur' : ''}">${hex16(v)}</span><span class="stk-mark">${mark}</span></div>`;
  }
  view.innerHTML = h;
}

// === MEMORY: THE PROGRAM'S VIEW ===
// The data the program defines, by its label (ARRAY: 01 02 03), and every other
// byte of segment 0080 it wrote since Assemble, except the stack.

let memFocusPrev = new Map();
function renderMemFocus286() {
  let box = document.getElementById('memFocus');
  if (!box) return;
  // An Import counts as a run (runGen286) that core/cpu/warnings.js did not see assembled.
  if (typeof warnGen286 !== 'undefined' && typeof runGen286 !== 'undefined' && runGen286 > 0 && warnGen286 !== runGen286) {
    box.innerHTML = '<div class="empty-state">After an Import the program\'s data is not known. All shows memory.</div>';
    return;
  }
  let names = new Map();
  if (typeof labels !== 'undefined' && labels && typeof asmLabelNames !== 'undefined')
    for (let k in labels) if (asmLabelNames.has(k) && !names.has(labels[k])) names.set(labels[k], k);
  let groups = [];
  for (let it of asmOutput) {
    if (it.type !== 'data') continue;
    let len = it.bytes ? it.bytes.length : it.words.length * 2;
    if (!len) continue;
    let last = groups[groups.length - 1], nm = names.get(it.addr);
    if (!nm && last && last.end === it.addr && last.word === !!it.words) { last.end += len; continue; }
    groups.push({ name: nm || '(data)', start: it.addr, end: it.addr + len, word: !!it.words });
  }
  let inGroup = off => groups.some(g => off >= g.start && off < g.end);
  let rows = [], next = new Map();
  let cell = (off, text) => {
    let key = off, v = text, chg = memFocusPrev.has(key) && memFocusPrev.get(key) !== v;
    next.set(key, v);
    return `<span class="${chg ? 'mf-chg' : ''}">${text}</span>`;
  };
  for (let g of groups) {
    let parts = [];
    if (g.word) for (let o = g.start; o < g.end && parts.length < 8; o += 2) parts.push(cell(o, hex16(rw(pa(0x80, o)))));
    else for (let o = g.start; o < g.end && parts.length < 16; o++) parts.push(cell(o, hex8(rb(pa(0x80, o)))));
    let more = (g.word ? (g.end - g.start) / 2 : g.end - g.start) - parts.length;
    rows.push(`<div class="mf-row"><span class="mf-name">${esc(g.name)}</span><span class="mf-addr">0080:${hex16(g.start)}</span><span class="mf-val">${parts.join(' ')}${more > 0 ? ` <span class="mf-more">+${more}</span>` : ''}</span></div>`);
  }
  if (typeof warnWritten286 !== 'undefined') {
    if (spGen !== runGen286) trackStack286();
    let stackLo = pa(SS, Math.min(spLow286, SP)), stackHi = pa(SS, Math.max(spHigh286, SP) - 1);
    let run = null, written = [];
    for (let off = 0; off <= 0xFFFF; off++) {
      let lin = pa(0x80, off), w = warnWritten286[lin];
      let take = w !== 0 && w <= ic && !inGroup(off) && !(lin >= stackLo && lin <= stackHi);
      if (take && run && run.end === off && run.end - run.start < 8) run.end++;
      else if (take) { run = { start: off, end: off + 1 }; written.push(run); }
      else run = null;
    }
    for (let r of written.slice(0, 16)) {
      let parts = [];
      for (let o = r.start; o < r.end; o++) parts.push(cell(o, hex8(rb(pa(0x80, o)))));
      rows.push(`<div class="mf-row mf-written"><span class="mf-name">written</span><span class="mf-addr">0080:${hex16(r.start)}</span><span class="mf-val">${parts.join(' ')}</span></div>`);
    }
    if (written.length > 16) rows.push(`<div class="mf-row mf-more">${written.length - 16} more rows: All shows them</div>`);
  }
  memFocusPrev = next;
  box.innerHTML = rows.length ? rows.join('')
    : '<div class="empty-state">No data yet. The program\'s DB and DW data shows here by name, and every byte it writes.</div>';
}
