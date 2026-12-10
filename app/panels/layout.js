// ============================================================
// workbench86 Panels Layout: Right panel HTML generator
// ============================================================

// A card's header opens and closes it, with the mouse or, as a Tab stop, with
// Enter or Space. Current instruction does not close and is no Tab stop. The
// board's key queue does not take these keys (app/main/editor.js stops them at
// <body>, as on a button).
function initCollapsibleCards() {
  document.querySelectorAll('.cd .ch').forEach(ch => {
    let hero = ch.closest('.cd').classList.contains('cd-hero');
    ch.addEventListener('click', () => {
      let card = ch.closest('.cd');
      if (card.classList.contains('cd-hero')) return;
      card.classList.toggle('collapsed');
      let expanded = !card.classList.contains('collapsed');
      ch.setAttribute('aria-expanded', expanded);
    });
    if (hero) return;
    ch.tabIndex = 0;
    ch.addEventListener('keydown', e => {
      if ((e.key !== 'Enter' && e.key !== ' ') || e.target !== ch || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      e.preventDefault();   // Space would also scroll the panel
      ch.click();
    });
  });
}

function buildRightPanel() {
  let rp = document.getElementById('rpContent');
  if (!rp) return;

  rp.innerHTML = `
    <div class="cyc">
      <span class="cyc-time" title="Cycles divided by the processor clock, plus the time WT1MS, WTNMS and TONE wait. The code inside other INT 28H calls is not counted, and neither is a HLT waiting for the timer. The simulated MUART timer still counts instructions, so a program paced by it shows the simulator's pace, not the board's. The board's clock has not been confirmed yet; the processor clock is half the CPU's CLK input.">Time: <b id="tmN">0.00 µs</b>
        <select id="clkSel" class="cyc-clk" aria-label="Processor clock used for Time" onchange="setClockMHz(this.value)">
          ${(typeof CLOCK_MHZ_CHOICES !== 'undefined' ? CLOCK_MHZ_CHOICES : [8]).map(v =>
            `<option value="${v}"${v === (typeof clockMHz286 !== 'undefined' ? clockMHz286 : 8) ? ' selected' : ''}>${v} MHz</option>`).join('')}
        </select>
      </span>
      <span class="cyc-time" title="Time since Zero was pressed (or since Assemble), at the same clock. To time one part of a program: stop at a breakpoint before it, press Zero, then Run to a breakpoint after it. Going Back before the Zero point starts the count from the beginning again.">Stopwatch: <b id="swN">0.00 µs</b>
        <button type="button" class="b b-out cyc-zero" id="swZero" onclick="zeroStopwatch286()" aria-label="Zero the stopwatch">Zero</button>
      </span>
    </div>
    <div class="cd cd-hero" role="region" aria-label="Current instruction"><div class="ch">Current instruction<span class="ch-count">
      <span title="80286 clock cycles of the executed instructions, from the 80C286 datasheet, with no wait states">Cycle: <b id="cyN">0</b></span>
      <span>Instr: <b id="inN">0</b></span>
    </span></div><div class="cb">
      <div class="ir-box" id="irD">(none)</div>
      <div class="sb-box desc-gap" id="stepBytes" hidden></div>
      <div class="desc-box desc-gap" id="desc">(none)</div>
      <div class="diff-box desc-gap" id="diffBox">(none)</div>
      <div class="warn-box desc-gap" id="warnBox" aria-live="polite" hidden></div>
    </div></div>
    <div class="cd" role="region" aria-label="General purpose registers"><div class="ch" role="button" aria-expanded="true">General purpose registers</div><div class="cb">
      <div class="rg rg-gp" id="rgGP"></div>
    </div></div>
    <div class="cd" role="region" aria-label="Segment registers"><div class="ch" role="button" aria-expanded="true">Segment registers</div><div class="cb">
      <div class="rg rg-seg" id="rgSeg"></div>
    </div></div>
    <div class="cd" role="region" aria-label="Control registers"><div class="ch" role="button" aria-expanded="true">Control <span class="ch-sub ch-sum" id="flSum"></span></div><div class="cb">
      <div class="rg rg-ctl" id="rgCtl"></div>
      <div class="fr fr-ctl" id="flG" role="group" aria-label="Flags"></div>
    </div></div>
    <div class="cd" role="region" aria-label="PAT Display"><div class="ch" role="button" aria-expanded="true">PAT Display <span class="ch-sub">INT 28H output</span></div><div class="cb">
      <div class="seg7-wrap" id="seg7Wrap"></div>
      <div class="pat-disp-lbl">7-segment display</div>
    </div></div>${typeof buildBoardCards === 'function' ? buildBoardCards() : ''}
    <div class="cd" role="region" aria-label="Stack"><div class="ch" role="button" aria-expanded="true">Stack <span class="ch-sub" id="stkInfo">SS:SP</span></div><div class="cb">
      <div class="stk" id="stkView"><div class="empty-state">No stack activity yet.<br>Run a program to see stack contents.</div></div>
    </div></div>
    <div class="cd" role="region" aria-label="Memory"><div class="ch" role="button" aria-expanded="true">Memory <span class="ch-sub ch-sum" id="memSum"></span></div><div class="cb">
      <div class="mem-toolbar">
        <input id="memAddr" type="text" value="0080:0100" autocomplete="off" class="mem-input" placeholder="seg:off" aria-label="Memory address">
        <button class="b b-out" onclick="viewMemAddr286()">View</button>
        <div class="mem-follow">
          <button class="b" id="followIP" onclick="toggleFollow('IP')" data-tip="Auto-follow CS:IP">IP</button>
          <button class="b" id="followSP" onclick="toggleFollow('SP')" data-tip="Auto-follow SS:SP">SP</button>
        </div>
      </div>
      <div class="mem-view-wrap">
        <div class="mg" id="memGrid"></div>
        <div class="mg-ascii" id="memAscii"></div>
      </div>
      <div class="mem-link" id="memLink" hidden></div>
    </div></div>
    <div class="cd collapsed" role="region" aria-label="Execution Trace"><div class="ch" role="button" aria-expanded="false">Execution Trace <span class="ch-sub" id="traceCount">0</span></div><div class="cb">
      <div class="trace" id="traceView"><div class="empty-state">No trace data yet.<br>Step or run a program to record execution.</div></div>
    </div></div>
    <div class="cd collapsed" role="region" aria-label="Watch"><div class="ch" role="button" aria-expanded="false">Watch</div><div class="cb">
      <div class="watch-input-row">
        <input id="watchInput" type="text" class="watch-input" placeholder="AX, DS:1000, [SI], label…" spellcheck="false" aria-label="Watch expression">
        <button class="b b-out" onclick="addWatch()">Add</button>
      </div>
      <div id="watchList" class="watch-list"><span class="watch-empty">Add expressions above (registers, addresses, labels)</span></div>
    </div></div>
    <div class="cd collapsed" role="region" aria-label="I/O Log"><div class="ch" role="button" aria-expanded="false">I/O Log <span class="ch-sub">last 30</span></div><div class="cb cb--flush">
      <div class="io-timeline" id="ioTimeline"></div>
      <div class="io-log" id="ioLog"><div class="empty-state">No I/O activity yet.</div></div>
    </div></div>`;

  // Enter in the address box does what the View button does.
  document.getElementById('memAddr').addEventListener('keydown', function(e) {
    if (e.key === 'Enter') { e.preventDefault(); viewMemAddr286(); }
  });
}
