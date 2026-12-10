// ============================================================
// workbench86 Panels Board: LED bars and on-screen keypad
// ============================================================
// The LEDs card draws the two 8-bit LED bars of the Applications Module, which
// sit on UPORT1 (90H) and UPORT2 (92H). It only reads ioPorts and never calls
// ioRead: ioRead logs the access (and a read of UIRQADR clears the pending
// interrupts) and readPort1 advances the ADC busy count and the disc encoder,
// so drawing the panel through them would change the program.
//
// A bit is drawn lit only when the model would drive it as an output and the
// program wrote a 1 there. Which bits are outputs follows the model's own rules:
//   Port 1: UPORT1CTL (88H), one bit per line, 1 = output (see readPort1).
//   Port 2: UMODEREG (86H) = 00H makes it the ADC input, any other value leaves
//           the latch on the lines (see readPort2).
// Input bits are drawn as inputs, not as off, because the program does not
// drive them. The number at the end of a row is the latch, the byte the
// program last wrote to the port, input bits included.
//
// The Keypad card puts the 16 hex keys on screen. A key adds the ASCII code of
// its label to the keyboard queue that INT 28H GETIN reads, with the letters in
// upper case: B gives 42H, while b typed on the PC keyboard gives 62H. Which
// codes the board's own keypad gives has not been recorded
// (docs/hardware-guide.md).
//
// The last drawn state is kept on the elements themselves (data-drawn), so a
// rebuilt panel is always drawn again.

const BOARD_P1_NAMES = ['EN', 'WR', 'BSY', 'RD', 'DSC', 'PZO', 'UTX', 'URX'];   // bit 0..7
let boardDocListeners = false;

function buildLedRow(port, addr, names) {
  let cells = '';
  for (let bit = 7; bit >= 0; bit--) {
    // Port 1 shows the signal names; a narrow panel shows the bit numbers instead.
    let label = names ? `<span class="led-name">${names[bit]}</span><span class="led-num">${bit}</span>` : String(bit);
    cells += `<span class="led-cell"><span class="led" id="led${port}_${bit}"></span>` +
             `<span class="led-bit${names ? ' led-bit-named' : ''}">${label}</span></span>`;
  }
  return `<div class="led-row" role="img" id="ledRow${port}" aria-label="Port ${port}">` +
         `<span class="led-port">Port ${port}<span class="led-addr">${addr}</span></span>` +
         `<span class="led-cells">${cells}</span>` +
         `<span class="led-hex" title="Latch: the byte the program last wrote to UPORT${port} (${addr}), input bits included">` +
         `<span id="ledHex${port}">00</span><span class="led-hex-lbl">latch</span></span></div>`;
}

function buildBoardCards() {
  let keys = '';
  for (let k = 0; k < 16; k++) {
    let ch = k.toString(16).toUpperCase();
    keys += `<button type="button" class="kp-key" data-key="${ch}" aria-label="Key ${ch}">${ch}</button>`;
  }
  return `
    <div class="cd" role="region" aria-label="LEDs"><div class="ch" role="button" aria-expanded="true">LEDs <span class="ch-sub">UPORT1 &middot; UPORT2</span></div><div class="cb">
      <div class="led-bars">
        ${buildLedRow(1, '90H', BOARD_P1_NAMES)}
        ${buildLedRow(2, '92H', null)}
      </div>
      <div class="led-legend"><span class="led-key"><span class="led led-on"></span>output 1</span><span class="led-key"><span class="led"></span>output 0</span><span class="led-key"><span class="led led-in"></span>input</span></div>
    </div></div>
    <div class="cd" role="region" aria-label="Keypad"><div class="ch" role="button" aria-expanded="true">Keypad <span class="ch-sub">GETIN</span></div><div class="cb">
      <div class="kp-grid" id="kpGrid">${keys}</div>
      <div class="kp-queue-row">
        <span class="kp-queue-lbl">Queue</span>
        <span class="kp-queue" id="kpQueue" aria-live="polite">empty</span>
        <button type="button" class="b b-out kp-clear" id="kpClear" aria-label="Clear key queue">Clear</button>
      </div>
      <div class="kp-note" title="The codes the board's own keypad gives have not been recorded yet.">ASCII codes, letters in upper case (B = 42H)</div>
    </div></div>`;
}

function initBoardCards() {
  // Keys typed on the PC keyboard reach the queue through the document listeners
  // in core/io/state.js, which were added before these, so the queue they
  // changed is already there to draw. Added once, however often this runs.
  if (!boardDocListeners) {
    boardDocListeners = true;
    document.addEventListener('keypress', renderKeyQueue);
    document.addEventListener('keydown', renderKeyQueue);
  }
  let grid = document.getElementById('kpGrid');
  if (!grid || grid.dataset.wired) return;
  grid.dataset.wired = '1';
  // A mouse click must not leave the focus on the key: Enter or Space typed
  // afterwards would press that key again instead of reaching GETIN.
  grid.addEventListener('mousedown', function(e) { if (e.target.closest('.kp-key')) e.preventDefault(); });
  grid.addEventListener('click', function(e) {
    let btn = e.target.closest('.kp-key');
    if (!btn) return;
    keyQueue.push(btn.dataset.key.charCodeAt(0));
    renderKeyQueue();
  });
  // Enter or Space on a key reached with Tab presses that key. The document
  // listeners in core/io/state.js would also queue 0DH for Enter and 20H for
  // Space, because a button is neither the editor nor an input box; stop them
  // here, but let Ctrl/Cmd+Enter (Assemble) and other shortcuts through.
  let plainKey = e => (e.key === 'Enter' || e.key === ' ') && !e.ctrlKey && !e.metaKey && !e.altKey;
  grid.addEventListener('keydown', function(e) { if (plainKey(e)) e.stopPropagation(); });
  grid.addEventListener('keypress', function(e) { if (plainKey(e)) e.stopPropagation(); });
  // Clear sits outside the grid; it gets the same rules, so a click does not
  // leave the focus on it and a later Enter still reaches GETIN.
  let clear = document.getElementById('kpClear');
  if (clear) {
    clear.addEventListener('mousedown', function(e) { e.preventDefault(); });
    clear.addEventListener('keydown', function(e) { if (plainKey(e)) e.stopPropagation(); });
    clear.addEventListener('keypress', function(e) { if (plainKey(e)) e.stopPropagation(); });
    clear.addEventListener('click', function() { keyQueue.length = 0; renderKeyQueue(); });
  }
}

function ledBitState(port, bit) {
  if (port === 1) {
    if (!((ioPorts[PORT_P1CTL] >> bit) & 1)) return 'in';
    return ((ioPorts[PORT_PORT1] >> bit) & 1) ? 'on' : 'off';
  }
  if (ioPorts[PORT_MODE] === 0x00) return 'in';
  return ((ioPorts[PORT_PORT2] >> bit) & 1) ? 'on' : 'off';
}

function renderLeds() {
  let p1 = ioPorts[PORT_PORT1], d1 = ioPorts[PORT_P1CTL], p2 = ioPorts[PORT_PORT2];
  let in2 = ioPorts[PORT_MODE] === 0x00 ? 1 : 0;
  let key = String(p1 | (d1 << 8) | (p2 << 16) | (in2 << 24));
  let row1 = document.getElementById('ledRow1');
  if (!row1 || row1.dataset.drawn === key) return;
  row1.dataset.drawn = key;
  for (let port = 1; port <= 2; port++) {
    let said = [];
    for (let bit = 7; bit >= 0; bit--) {
      let st = ledBitState(port, bit);
      let el = document.getElementById(`led${port}_${bit}`);
      el.className = 'led' + (st === 'on' ? ' led-on' : st === 'in' ? ' led-in' : '');
      let name = port === 1 ? `bit ${bit} (${BOARD_P1_NAMES[bit]})` : `bit ${bit}`;
      el.title = `Port ${port} ${name}: ` + (st === 'in'
        ? (port === 1 ? 'input (UPORT1CTL bit is 0)' : 'input (UMODEREG is 00H)')
        : st === 'on' ? 'output, 1' : 'output, 0');
      said.push(`${port === 1 ? BOARD_P1_NAMES[bit] : bit} ${st === 'in' ? 'input' : st === 'on' ? '1' : '0'}`);
    }
    let latch = port === 1 ? p1 : p2;
    document.getElementById(`ledHex${port}`).textContent = hex8(latch);
    document.getElementById(`ledRow${port}`).setAttribute('aria-label',
      `Port ${port} LEDs, latch ${hex8(latch)}H, bit 7 to 0: ${said.join(', ')}`);
  }
}

function renderKeyQueue() {
  let el = document.getElementById('kpQueue');
  if (!el) return;
  let s = keyQueue.length ? keyQueue.slice(0, 12).map(hex8).join(' ') + (keyQueue.length > 12 ? ` +${keyQueue.length - 12}` : '') : 'empty';
  if (el.textContent === s) return;
  el.textContent = s;
  el.classList.toggle('kp-queue-empty', !keyQueue.length);
}

function renderBoardIO() {
  renderLeds();
  renderKeyQueue();
}
