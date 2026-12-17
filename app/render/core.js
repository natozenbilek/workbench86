// Render Core: Status, registers, memory, stack, trace

function setSt(s) {
  // While a board is connected the status bar pill describes the BOARD link, not the simulator.
  // BOARD RUNNING: G was sent and no PAT: has come back yet.
  if (typeof simLocked === 'function' && simLocked())
    s = serialBusy === 'upload' ? 'UPLOADING' : (serialBusy === 'G' || boardRunning) ? 'BOARD RUNNING' : 'BOARD';
  let e=document.getElementById('st');e.textContent=s;
  e.className='pill p-'+{READY:'rdy',RUNNING:'run',HALTED:'hlt',ERROR:'err',BOARD:'hlt',UPLOADING:'run','BOARD RUNNING':'run'}[s];
  if (typeof fitStatusBar === 'function') fitStatusBar();   // the board's states are wider than RUNNING (styles/utilities.css)
}
// The one line a screen reader is told of the banner's errors, once and
// politely, in one live region: the status bar where it is one itself (sLog
// has written the line there, and sLog('', 0) empties it), #errorSay otherwise
// (index.html). '' empties #errorSay when the banner goes (the errors gone, its
// x, an edit, another file in front): the node stays, so the next line is
// read, the same one too.
function errorSayTo() {
  let log = document.getElementById('log');
  return log && log.hasAttribute('aria-live') ? log : document.getElementById('errorSay');
}
function errorSay(text) {
  let say = errorSayTo();
  clearTimeout(errorSay.at);
  if (!say || say === document.getElementById('log')) return say;
  say.textContent = '';
  if (text) errorSay.at = setTimeout(function () { say.textContent = text; }, 30);   // emptied first: the same text again is read again
  return say;
}
// The banner goes: its x, an edit of its file, another file in front
// (liveBannerEdited, app/editor/analysis.js). The status bar's line goes with
// it while the bar still has it, and so does a screen reader's.
function errorBannerHide() {
  let b = document.getElementById('errorBanner'), msg = document.getElementById('errorMsg'), log = document.getElementById('log');
  if (!b) return;
  b.hidden = true;
  if (log && msg && log.whole === msg.textContent) sLog('', 0);
  else errorSay('');
}
// The x also gives the focus back to the editor, as the find bar's does
// (closeBar, app/ui/search-replace.js); with a Markdown file shown as a page,
// to the first button above it; with no file open, to the welcome screen's.
function errorBannerClose() {
  errorBannerHide();
  let back = typeof ed !== 'undefined' && activeTabKey && ed.getClientRects().length ? ed
    : document.querySelector('#mdBar:not([hidden]) button') || document.querySelector('#edWelcome:not([hidden]) .ew-action');
  if (back) back.focus();
}
// keepBanner: an assembler error stays in the banner above the editor. With
// err too, the message is red in the status bar alone: a refusal such as
// Watch's 17th row, which leaves the assembler's errors in the banner.
function sLog(m,err,keepBanner) {
  let e=document.getElementById('log');
  if(!e) return;
  // Assemble's errors (every line "Line n: ...", under A02's line of an Upload
  // too) are listed in full in the banner (and in Problems); of two or more,
  // the status bar shows how many and the first. That one line is what a
  // screen reader is told of an error (errorSay, above): the banner itself is
  // not a live region, so a list of 500 is not read out at once.
  m=String(m||'');
  let lines=m.split('\n'), h=lines.length>1&&!/^Line \d+: /.test(lines[0])?1:0, errs=lines.slice(h);
  let list=!!err&&errs.length>1&&errs.every(l=>/^Line \d+: /.test(l));
  let shown=list?(h?lines[0]+' ':'')+errs.length+' errors. '+errs[0]:m;
  e.className='sb-item sb-log'+(err?' sb-error':' sb-success');
  e.textContent=shown;
  e.title=shown;   // the bar cuts a long line; hover shows it whole. Not the list: a screen reader takes it for the bar's name
  e.whole=m;       // the whole message (A02, app/serial/upload.js; liveBannerEdited, app/editor/analysis.js)
  // Show error banner for assembly errors
  let banner = document.getElementById('errorBanner');
  if (banner && err && !keepBanner) {
    let msg = document.getElementById('errorMsg');
    msg.textContent = m;
    banner.hidden = false;
    msg.scrollTop = 0;   // a long list scrolls (styles/utilities.css): a new one starts at its first line
    if (typeof errorSay === 'function') errorSay(shown);   // read out once (above)
  } else if (banner && !err && !keepBanner) {
    banner.hidden = true;
    if (typeof errorSay === 'function') errorSay('');
  }
  if (typeof fitStatusBar === 'function') fitStatusBar();
}
// A message that has shorter forms, the longest first: the status bar shows the
// first one it shows whole (at 1280 px it has about 240 px; F9, Translate to
// ASM). Its tooltip has the first with `more`, and a screen reader hears them
// (the bar is a live region: a part only it reads).
function sLogFit(forms, more, err, keepBanner) {
  let e = document.getElementById('log');
  for (let i = 0; i < forms.length; i++) {
    sLog(forms[i], err, keepBanner);
    if (!e || !(e.scrollWidth > e.clientWidth + 1)) break;
  }
  if (!e) return;
  let full = forms[0] + (more ? ' ' + more : '');
  e.title = full;
  if (full === e.textContent || !e.appendChild) return;
  let s = document.createElement('span');
  s.className = 'sr-only';
  s.textContent = ' ' + (e.textContent === forms[0] ? more : full);
  e.appendChild(s);
}
// The processor clock used to turn the 80286 cycle count (core/cpu/timing.js)
// into time. The board's clock has not been confirmed, so the user picks it.
const CLOCK_MHZ_CHOICES = [6, 8, 10, 12.5, 16];
let clockMHz286 = 8;
try {
  let saved = parseFloat(localStorage.getItem('workbench86_clock_mhz'));
  if (CLOCK_MHZ_CHOICES.includes(saved)) clockMHz286 = saved;
} catch (_) {}
function setClockMHz(v) {
  v = parseFloat(v);
  if (!CLOCK_MHZ_CHOICES.includes(v)) return;
  clockMHz286 = v;
  try { localStorage.setItem('workbench86_clock_mhz', String(v)); } catch (_) {}
  renderTime286();
}
// The unit is picked after rounding, so 0.9999996 s reads 1.000 s, not 1000.000 ms.
function fmtTime286(sec) {
  let us = sec * 1e6;
  if (+us.toFixed(1) < 1000) return us.toFixed(us < 10 ? 2 : 1) + ' µs';
  let ms = sec * 1e3;
  if (+ms.toFixed(3) < 1000) return ms.toFixed(3) + ' ms';
  return sec.toFixed(3) + ' s';
}
// Warnings and notes from core/cpu/warnings.js, up to the current step. The
// latest one is shown; the title lists the last few.
function renderWarnings286() {
  let el = document.getElementById('warnBox');
  if (!el) return;
  let ws = typeof warningsUpToNow286 === 'function' ? warningsUpToNow286() : [];
  if (!ws.length) { if (!el.hidden) { el.hidden = true; el.textContent = ''; el.title = ''; } return; }
  let last = warningToShow286();
  let nWarn = ws.filter(w => w.kind !== 'read').length, nNote = ws.length - nWarn;
  let head = (last.kind === 'read' ? 'Note' : 'Warning') + (last.step === ic ? '' : ` (step ${last.step})`);
  let counts = [nWarn ? `${nWarn} warning${nWarn > 1 ? 's' : ''}` : '', nNote ? `${nNote} note${nNote > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ');
  el.hidden = false;
  el.className = 'warn-box desc-gap' + (last.kind === 'read' ? ' warn-note' : '');
  el.innerHTML = `<b>${head}:</b> ${last.text}` + (ws.length > 1 ? `<span class="warn-count">${counts} so far</span>` : '');
  el.title = ws.slice(-6).map(w => `${w.kind === 'read' ? 'Note' : 'Warning'} (step ${w.step}): ${w.text}`).join('\n');
}
// The stopwatch measures from the point where Zero was pressed: its mark is the
// step number and the counters there. The mark is dropped, and the stopwatch
// counts from the start again, when a new run begins (Assemble or Import) or
// when Back goes to a step before it; stepping on from there could take another
// path, and the old mark would no longer belong to it.
let swMark286 = { gen: -1, ic: 0, clk: 0, wait: 0 };
function zeroStopwatch286() {
  swMark286 = { gen: runGen286, ic: ic, clk: clk286, wait: waitMs286 };
  renderTime286();
}
function renderStopwatch286() {
  let el = document.getElementById('swN');
  if (!el) return;
  if (swMark286.gen !== runGen286 || ic < swMark286.ic) swMark286 = { gen: runGen286, ic: 0, clk: 0, wait: 0 };
  let clk = clk286 - swMark286.clk, n = ic - swMark286.ic;
  el.textContent = fmtTime286(clk / (clockMHz286 * 1e6) + (waitMs286 - swMark286.wait) / 1000);
  el.title = `${clk} cycle${clk === 1 ? '' : 's'}, ${n} instruction${n === 1 ? '' : 's'} since ` + (swMark286.ic || swMark286.clk ? 'Zero' : 'Assemble');
}
// A mouse click must not leave the focus on Zero: Enter or Space typed later
// would press it again and also reach GETIN through the document listeners.
document.addEventListener('mousedown', function(e) { if (e.target && e.target.id === 'swZero') e.preventDefault(); });
// Enter or Space on Zero reached with Tab zeroes the stopwatch only: as on the
// keypad keys, it does not also reach GETIN through the document listeners.
// Caught on the way down, before those listeners; the click still happens.
function zeroKeyStop286(e) {
  if (e.target && e.target.id === 'swZero' && (e.key === 'Enter' || e.key === ' ') && !e.ctrlKey && !e.metaKey && !e.altKey) e.stopPropagation();
}
document.addEventListener('keydown', zeroKeyStop286, true);
document.addEventListener('keypress', zeroKeyStop286, true);
// A letter or digit typed while the clock list has the focus goes to the key
// queue, as anywhere else on the page, instead of picking a clock by its first
// character. Cancelling the keydown also cancels its keypress, so the
// character is queued here, once, by the queue's own rule (keyQueueCode,
// core/io/state.js). ? is left to the page: the shortcuts list opens on it while
// no program runs (app/main/editor.js), and while one runs the queue takes it
// from its keypress. Enter to the queue's keydown, Space to
// the list; a key with Alt to its keypress, which comes only when Alt typed a
// character (Option+L is @ on a German Mac, Alt+X types nothing on Windows).
document.addEventListener('keydown', function(e) {
  if (!e.target || e.target.id !== 'clkSel' || e.defaultPrevented || e.key === '?') return;
  if (e.key === 'Enter' || e.key === ' ' || e.altKey) return;
  let c = keyQueueCode(e);
  if (c < 0) return;
  e.preventDefault();
  keyQueue.push(c);
  if (typeof renderKeyQueue === 'function') renderKeyQueue();
});
function renderTime286() {
  let el = document.getElementById('tmN');
  if (!el) return;
  renderStopwatch286();
  el.textContent = fmtTime286(clk286 / (clockMHz286 * 1e6) + waitMs286 / 1000);
  let sel = document.getElementById('clkSel');
  if (sel && sel.value !== String(clockMHz286)) sel.value = String(clockMHz286);
}

let prevRegVals = {};

// Back and Fwd: enabled while there is a step to undo or redo, also after a Pause (sim.js).
// How many there are is in the tooltip and the aria-label, not the label, so the
// run bar keeps its width and stays one row however long the history gets.
function updBackFwd() {
  let bb=document.getElementById('stepBackBtn'),bf=document.getElementById('stepFwdBtn');
  let locked=typeof simLocked==='function'&&simLocked();
  // Which step Back or Fwd would take, and how many instructions it holds (app/panels/neteffect.js)
  let say = typeof netStepSay286 === 'function' ? netStepSay286 : null;
  let past = stepPast.length ? stepPast[stepPast.length - 1] : null, next = stepFuture.length ? stepFuture[stepFuture.length - 1] : null;
  if(bb){bb.disabled=running||!stepPast.length||locked;backFwdLabel286(bb,'\u2190 Back','Step back','Undo the last Step or Run',stepPast.length,'to undo',past&&say?'the last is '+say(past,ic-past.ic):'');}
  if(bf){bf.disabled=running||!stepFuture.length||locked;backFwdLabel286(bf,'Fwd \u2192','Fwd, redo step','Redo a step undone with Back',stepFuture.length,'to redo',next&&say?'the next is '+say(next,next.ic-ic):'');}
  for(let id of ['stepOverBtn','stepOutBtn','stepIterBtn','stepLoopEndBtn']){let b=document.getElementById(id);if(b)b.disabled=running||locked;}   // they run as a Run does
  let bo=document.getElementById('backOutBtn');if(bo)bo.disabled=running||!stepPast.length||locked;   // as Back
  let more=document.getElementById('stepMoreBtn');if(more)more.disabled=locked;
  if(locked&&typeof stepMenuClose286==='function')stepMenuClose286();   // app/main/editor.js
}
function backFwdLabel286(btn, label, name, tip, n, what, which) {
  let count = n + (n === 1 ? ' step ' : ' steps ') + what + (n && which ? '; ' + which : '');
  let aria = n ? name + ', ' + count : name, dataTip = n ? tip + ' (' + count + ')' : tip;
  if (btn.textContent !== label) btn.textContent = label;
  if (btn.getAttribute('aria-label') !== aria) btn.setAttribute('aria-label', aria);   // only on a change: a Run calls this at every step
  if (btn.dataset.tip !== dataTip) btn.dataset.tip = dataTip;
}
function renderAll() {
  let curRegs = {AX,BX,CX,DX,SI,DI,SP,BP,CS,DS,SS,ES,IP,FLAGS};

  let gpHtml = '';
  let gpRegs = [[AX,'AX',`${hex8(getAH())}:${hex8(getAL())}`],[BX,'BX',`${hex8(getBH())}:${hex8(getBL())}`],
                [CX,'CX',`${hex8(getCH())}:${hex8(getCL())}`],[DX,'DX',`${hex8(getDH())}:${hex8(getDL())}`],
                [SI,'SI',''],[DI,'DI',''],[SP,'SP',''],[BP,'BP','']];
  for(let[v,n,split] of gpRegs) {
    let changed = prevRegVals[n] !== undefined && prevRegVals[n] !== v;
    gpHtml+=`<div class="rc${changed?' rc-flash':''}"><span class="rn">${n}</span><span class="rv">${hex16(v)}</span>${split?`<span class="rv-split">${split}</span>`:''}</div>`;
  }
  document.getElementById('rgGP').innerHTML=gpHtml;

  let segHtml='';
  for(let[v,n] of [[CS,'CS'],[DS,'DS'],[SS,'SS'],[ES,'ES']]) {
    let changed = prevRegVals[n] !== undefined && prevRegVals[n] !== v;
    segHtml+=`<div class="rc${changed?' rc-flash':''}"><span class="rn">${n}</span><span class="rv">${hex16(v)}</span></div>`;
  }
  document.getElementById('rgSeg').innerHTML=segHtml;

  let ctlHtml='';
  for(let[v,n] of [[IP,'IP'],[FLAGS,'FLAGS'],[pa(CS,IP),'PhysAddr']]) {
    let changed = n !== 'PhysAddr' && prevRegVals[n] !== undefined && prevRegVals[n] !== v;
    ctlHtml+=`<div class="rc${changed?' rc-flash':''}"><span class="rn">${n}</span><span class="rv">${n==='PhysAddr'?'0x'+(v).toString(16).toUpperCase().padStart(5,'0'):hex16(v)}</span></div>`;
  }
  document.getElementById('rgCtl').innerHTML=ctlHtml;

  prevRegVals = {AX,BX,CX,DX,SI,DI,SP,BP,CS,DS,SS,ES,IP,FLAGS};

  let fhtml='';
  for(let[b,n] of [[OF,'OF'],[DF,'DF'],[IF_,'IF'],[TF,'TF'],[SF,'SF'],[ZF,'ZF'],[AF,'AF'],[PF,'PF'],[CF,'CF']]) {
    fhtml+=`<span class="flb${gf(b)?' fs':''}">${n}</span>`;
  }
  document.getElementById('flG').innerHTML=fhtml;
  let flSum = document.getElementById('flSum');   // in the Control header, shown while the card is closed
  if (flSum) {
    let on = [[OF,'OF'],[DF,'DF'],[IF_,'IF'],[TF,'TF'],[SF,'SF'],[ZF,'ZF'],[AF,'AF'],[PF,'PF'],[CF,'CF']].filter(([b]) => gf(b)).map(([, n]) => n);
    flSum.textContent = 'flags: ' + (on.length ? on.join(' ') : 'none set');
  }

  document.getElementById('irD').textContent=curInstr;
  document.getElementById('desc').textContent=curDesc;
  document.getElementById('diffBox').textContent = typeof netCardText286 === 'function' ? netCardText286() : lastDiff;   // all the last step changed (app/panels/neteffect.js)
  document.getElementById('cyN').textContent=clk286;
  document.getElementById('inN').textContent=ic;
  renderTime286();
  renderWarnings286();

  document.getElementById('stkInfo').textContent=`${hex16(SS)}:${hex16(SP)}`;
  let shtml='';
  let sBase = SP;
  for(let i=0;i<16;i++){
    let a=(sBase+i*2)&0xFFFF;
    let v=rw(pa(SS,a));
    let cls = 'stk-val';
    if (i === 0) cls += ' stk-cur';
    else if (v !== 0) cls += ' stk-nz';
    shtml+=`<div class="stk-row"><span class="stk-addr">${hex16(a)}</span><span class="${cls}">${hex16(v)}</span></div>`;
  }
  document.getElementById('stkView').innerHTML=shtml;

  renderMem();
  renderIOLog();
  renderIOTimeline();
  renderTrace();

  updBackFwd();

  updLn();
  if (typeof renderWatches === 'function') renderWatches();
  if (typeof updateCurLineBar === 'function') updateCurLineBar();
  if (typeof update7SegDisplay === 'function') update7SegDisplay();
  if (typeof renderBoardIO === 'function') renderBoardIO();
}

function toggleFollow(mode) {
  memFollowMode = memFollowMode === mode ? null : mode;
  document.getElementById('followIP').classList.toggle('active', memFollowMode === 'IP');
  document.getElementById('followSP').classList.toggle('active', memFollowMode === 'SP');
  renderMem();
}

// seg:off: a hex segment or a segment register, and the offset with or without
// an H and brackets, as the lab sheet writes it (0080:1000, DS:1000H,
// 0080:[1000]). null for anything else. Used by the Memory card and by Watch.
function segOffForm286(text) {
  let m = String(text).trim().toUpperCase().match(/^(?:(CS|DS|SS|ES)|([0-9A-F]+)H?)\s*:\s*\[?\s*([0-9A-F]+)H?\s*\]?$/);
  if (!m) return null;
  let regs = { CS: CS, DS: DS, SS: SS, ES: ES };
  return { seg: m[1] ? regs[m[1]] : parseInt(m[2], 16), off: parseInt(m[3], 16) };
}
// The address the Memory card shows: CS:IP or SS:SP while it follows one, else
// what the address box holds (seg:off, or an offset in segment 0080).
function memAddrTarget286() {
  if (memFollowMode === 'IP') return { seg: CS, off: IP };
  if (memFollowMode === 'SP') return { seg: SS, off: SP };
  let input = document.getElementById('memAddr').value.trim();
  let lab = segOffForm286(input);
  if (lab) return lab;
  let bare = input.match(/^\[\s*([0-9A-Fa-f]+)[Hh]?\s*\]$/);       // [1000]: an offset in 0080, like a bare 1000
  if (bare) return { seg: 0x80, off: parseInt(bare[1], 16) };
  return { seg: 0x80, off: parseInt(input, 16) || 0x100 };
}
// View, or Enter in the address box. While the card follows IP or SP it would
// ignore the typed address, so it stops following and shows that address.
function viewMemAddr286() {
  if (memFollowMode) toggleFollow(memFollowMode);
  else renderMem();
}

function renderMem() {
  let { seg, off } = memAddrTarget286();
  if (memFollowMode) document.getElementById('memAddr').value = hex16(seg) + ':' + hex16(off);
  let memSum = document.getElementById('memSum');   // shown while the card is closed
  if (memSum) memSum.textContent = hex16(seg) + ':' + hex16(off);

  let html = '';
  let base = off & ~7;
  let newSnapshot = new Uint8Array(64);
  let sameRegion = (base === prevMemBase && seg === prevMemSeg);

  for (let r = 0; r < 8; r++) {
    let rowAddr = base + r * 8;
    html += `<span class="ma">${hex16(rowAddr)}</span>`;
    for (let c = 0; c < 8; c++) {
      let idx = r * 8 + c;
      let a = rowAddr + c;
      let physA = pa(seg, a);
      let v = rb(physA);
      newSnapshot[idx] = v;
      let cl = 'mv';
      if (v) cl += ' nz';
      if (a === IP) cl += ' pc-m';
      if (a === SP) cl += ' sp-m';
      if (sameRegion && prevMemSnapshot[idx] !== v) cl += ' chg';
      html += `<span class="${cl}">${hex8(v)}</span>`;
      // The second half's address: shown where a narrow panel has 4 bytes a row (styles/panels.css)
      if (c === 3) html += `<span class="ma ma-half">${hex16(rowAddr + 4)}</span>`;
    }
  }
  prevMemSnapshot = newSnapshot;
  prevMemBase = base;
  prevMemSeg = seg;
  document.getElementById('memGrid').innerHTML = html;
}

function renderTrace() {
  let el = document.getElementById('traceView');
  if (!el) return;
  document.getElementById('traceCount').textContent = execTrace.length;
  if (!execTrace.length) { el.innerHTML = '<div class="empty-state">No trace data yet.<br>Step or run a program to record execution.</div>'; return; }
  let last = execTrace.slice(-80);
  // Alignment: each change in a box of its own, all as wide (AX:1234→68AC), so the lines of a
  // row's changes end at its right edge with the changes in columns, a space apart. The ", "
  // between them is kept for copying, its comma in a box of no width (a comma at the end of all
  // lines but the last put that one a character right).
  let chg = d => d.split(', ').map((c, i, a) => '<span class="trace-chg">' + c + (i < a.length - 1 ? '<span class="trace-sep">,</span>' : '') + '</span>').join(' ');
  let html = last.map(t =>
    `<div class="trace-row"><span class="trace-addr">${hex16(t.ip)}</span><span class="trace-op">${t.op}</span>${t.diff?`<span class="trace-diff">${chg(t.diff)}</span>`:''}</div>`
  ).join('');
  el.innerHTML = html;
  el.scrollTop = el.scrollHeight;
}
