(function () {
  'use strict';

  let matches = [], idx = 0, caseSensitive = false;
  let bar, searchInput, replaceInput, countEl, mark, ownEdit = false;

  // The match found shows as a mark over the editor: the focus stays in the
  // find box while you type, so the editor's own selection is not drawn, and
  // moving the focus there would send the next keys into the code. Columns are
  // counted as the editor draws a tab, to its tab-size (visCol, app/main/editor.js).
  function placeMark() {
    if (!mark) return;
    const ed = document.getElementById('ed');
    if (!bar || bar.hidden || !matches.length || ed.readOnly) { mark.hidden = true; return; }
    const start = matches[idx], end = start + searchInput.value.length, from = ed.value.lastIndexOf('\n', start - 1) + 1;
    const cs = getComputedStyle(ed), lh = parseFloat(cs.lineHeight) || 20;
    const cw = typeof _charWidth === 'number' && _charWidth > 0 ? _charWidth : 7.8;
    const line = ed.value.slice(0, start).split('\n').length - 1, col = visCol(ed.value.slice(from, start));
    mark.style.top = (parseFloat(cs.paddingTop) + line * lh - ed.scrollTop) + 'px';
    mark.style.left = (parseFloat(cs.paddingLeft) + col * cw - ed.scrollLeft) + 'px';
    mark.style.width = Math.max(2, (visCol(ed.value.slice(from, end)) - col) * cw) + 'px';
    mark.style.height = lh + 'px';
    mark.hidden = false;
  }

  function buildBar() {
    bar = document.createElement('div');
    bar.className = 'search-bar';
    bar.hidden = true;
    bar.innerHTML = `
      <input class="search-input" id="srSearch" placeholder="Search…" autocomplete="off" spellcheck="false">
      <span class="search-count" id="srCount"></span>
      <button class="search-btn b b-out" id="srPrev" title="Previous (Shift+Enter)">▲</button>
      <button class="search-btn b b-out" id="srNext" title="Next (Enter)">▼</button>
      <button class="search-btn b b-out" id="srCase" title="Case sensitive">Aa</button>
      <button class="search-btn b b-out" id="srClose" title="Close (Esc)" aria-label="Close">×</button>
      <span class="search-break"></span>
      <input class="search-input" id="srReplace" placeholder="Replace…" autocomplete="off" spellcheck="false">
      <button class="search-btn b b-out" id="srReplaceOne">Replace</button>
      <button class="search-btn b b-out" id="srReplaceAll">Replace All</button>
    `;
    const tabBarWrap = document.querySelector('.ep .tab-bar-wrap');
    tabBarWrap.insertAdjacentElement('afterend', bar);

    mark = document.createElement('div');
    mark.className = 'sr-mark';
    mark.hidden = true;
    const wrap = document.querySelector('.ed-wrap');
    if (wrap) wrap.insertBefore(mark, wrap.firstChild);   // under the coloured text
    const edEl = document.getElementById('ed');
    edEl.addEventListener('scroll', placeMark);
    // Typing, Undo or another tab changes the text, and the colours are drawn
    // again: the matches are looked up again too, so the mark stays on one.
    // An edit before the current match moves it by the length of the edit.
    let textLen = edEl.value.length;
    new MutationObserver(function () {
      // Replace and Replace All have set the matches themselves (runSearch)
      if (!bar || bar.hidden || ownEdit) { ownEdit = false; textLen = edEl.value.length; return; }
      let near = matches[idx], d = edEl.value.length - textLen, c = edEl.selectionEnd;
      textLen = edEl.value.length;
      if (near !== undefined) {
        if (d > 0 && c - d <= near) near += d;
        else if (d < 0 && c <= near) near = Math.max(c, near + d);
      }
      findAll(near); updateCount(); placeMark();
    })
      .observe(document.getElementById('edHL'), { childList: true });

    searchInput  = document.getElementById('srSearch');
    replaceInput = document.getElementById('srReplace');
    countEl      = document.getElementById('srCount');

    searchInput.addEventListener('input', runSearch);
    document.getElementById('srPrev').addEventListener('click', goPrev);
    document.getElementById('srNext').addEventListener('click', goNext);
    document.getElementById('srCase').addEventListener('click', toggleCase);
    document.getElementById('srReplaceOne').addEventListener('click', replaceOne);
    document.getElementById('srReplaceAll').addEventListener('click', replaceAll);
    document.getElementById('srClose').addEventListener('click', () => closeBar());   // not the click as stay: the editor takes the focus

    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); e.shiftKey ? goPrev() : goNext(); }
      if (e.key === 'Escape') closeBar();
    });
    replaceInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeBar();
    });
  }

  function openBar() {
    if (!bar) buildBar();
    bar.hidden = false;
    const ed = document.getElementById('ed');
    const sel = ed.value.substring(ed.selectionStart, ed.selectionEnd);
    if (sel && !sel.includes('\n')) searchInput.value = sel;
    searchInput.focus();
    searchInput.select();
    runSearch();
  }

  // stay: the focus stays where it is (the terminal's input line).
  function closeBar(stay) {
    if (bar) bar.hidden = true;
    if (mark) mark.hidden = true;
    if (!stay) document.getElementById('ed').focus();
  }
  // Escape in the panel under the editor closes it too (app/panels/bottom.js).
  window.searchBarClose = function () { if (bar && !bar.hidden) closeBar(); };

  // Every match of the find box in the text. After an edit (near is the old
  // match's place) the current one is the match nearest to where it was.
  function findAll(near) {
    const q = searchInput.value;
    matches = [];
    if (q) {
      const re = new RegExp(escapeRegex(q), caseSensitive ? 'g' : 'gi');
      const text = document.getElementById('ed').value;
      let m;
      while ((m = re.exec(text)) !== null) matches.push(m.index);
    }
    if (near !== undefined && matches.length) {
      idx = 0;
      matches.forEach((p, i) => { if (Math.abs(p - near) < Math.abs(matches[idx] - near)) idx = i; });
    }
    idx = Math.max(0, Math.min(idx, matches.length - 1));
  }

  function runSearch() {
    idx = 0;
    findAll();
    if (!searchInput.value) { countEl.textContent = ''; placeMark(); return; }
    updateCount();
    if (matches.length) selectMatch(0); else placeMark();
  }

  function escapeRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function selectMatch(i) {
    idx = i;
    const ed = document.getElementById('ed');
    const start = matches[i];
    const end = start + searchInput.value.length;
    ed.setSelectionRange(start, end);   // selected for Replace, and when the editor gets the focus back
    updateCount();
    // Scroll the editor to show the match, down and across
    const lh = parseFloat(getComputedStyle(ed).lineHeight) || 20;
    const line = ed.value.substring(0, start).split('\n').length - 1;
    ed.scrollTop = Math.max(0, line * lh - ed.clientHeight / 2);
    const cw = typeof _charWidth === 'number' && _charWidth > 0 ? _charWidth : 7.8;
    const x = visCol(ed.value.slice(ed.value.lastIndexOf('\n', start - 1) + 1, start)) * cw;
    if (x < ed.scrollLeft || x > ed.scrollLeft + ed.clientWidth - 40) ed.scrollLeft = Math.max(0, x - ed.clientWidth / 3);
    placeMark();
  }

  function goNext() { if (!matches.length) return; selectMatch((idx + 1) % matches.length); }
  function goPrev() { if (!matches.length) return; selectMatch((idx - 1 + matches.length) % matches.length); }

  function updateCount() {
    countEl.textContent = matches.length ? `${idx + 1} of ${matches.length}` : (searchInput.value ? '0 results' : '');
  }

  function toggleCase() {
    caseSensitive = !caseSensitive;
    document.getElementById('srCase').style.opacity = caseSensitive ? '1' : '0.45';
    runSearch();
  }

  function replaceOne() {
    if (!matches.length) return;
    const ed = document.getElementById('ed');
    if (ed.readOnly) return;   // a .md file in its preview (app/editor/mdview.js)
    const start = matches[idx];
    const end = start + searchInput.value.length;
    if (ed.selectionStart !== start || ed.selectionEnd !== end) { selectMatch(idx); return; }
    const val = ed.value;
    ed.value = val.substring(0, start) + replaceInput.value + val.substring(end);
    ownEdit = true;
    ed.dispatchEvent(new Event('input'));
    runSearch();
  }

  function replaceAll() {
    if (!matches.length) return;
    const ed = document.getElementById('ed');
    if (ed.readOnly) return;
    const flags = caseSensitive ? 'g' : 'gi';
    const re = new RegExp(escapeRegex(searchInput.value), flags);
    const text = replaceInput.value;
    ed.value = ed.value.replace(re, () => text);   // as typed: $& or $1 in it is not a pattern
    ownEdit = true;
    ed.dispatchEvent(new Event('input'));
    runSearch();
  }

  // Ctrl+F (Cmd+F on a Mac) in the editor or the find bar opens this bar; elsewhere the browser's own find
  document.addEventListener('keydown', function (e) {
    const a = document.activeElement;
    const inEditor = a && (a.id === 'ed' || (bar && bar.contains(a)));
    if ((e.ctrlKey || e.metaKey) && e.key === 'f' && inEditor) { e.preventDefault(); openBar(); }
    // The terminal's input line keeps its Escape and the focus: the bar closes,
    // and the line stays as it is (app/panels/bottom.js).
    if (e.key === 'Escape' && bar && !bar.hidden) closeBar(!!(a && a.closest && a.closest('#termPanel input')));
  });
})();
