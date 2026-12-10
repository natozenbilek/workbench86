// ============================================================
// workbench86 PATCALLS.INC (built-in): the text of the read-only tab
// ============================================================
//
// INCLUDE PATCALLS.INC reads no file: the names are the PATCALLS table of
// core/cpu/core.js. This file writes that table out as the text the tab shows
// (app/files/virtual.js), with a line on each name in workbench86's own words.
// It reads PATCALLS and changes nothing; tests/patcalls.test.js checks that the
// text assembles and gives every name the value the table has.

// Each group: its heading and its names, with what each one is. "Not in the
// simulator" and the rest say how far workbench86 goes; core/cpu/int28.js has
// the services.
const PATCALLS_GROUPS = [
  ['Where programs live, and the monitor\'s interrupt', [
    ['USER', 'INT USER is INT 28H, the PAT monitor'],
    ['USRBSE', 'the offset a program starts at'],
    ['USRSEG', 'the segment programs are loaded into'],
    ['SYSSEG', 'the segment of the monitor\'s own data'],
  ]],
  ['The display, and the devices of WRITE and WRITLN (in BL).\nNone of these has been checked on a board.', [
    ['KYDBUF', 'the monitor\'s display buffer, in SYSSEG'],
    ['DT1', 'device 0'],
    ['DT2', 'device 1'],
    ['DP', 'device 2'],
    ['DKD', 'device 3: keypad display (April 2026 notes)'],
    ['DCAS', 'device 4'],
  ]],
  ['Interrupt controller ports', [
    ['PIC0', 'command; 20H clears what is pending'],
    ['PIC1', 'mask; kept, the simulator ignores it'],
  ]],
  ['MUART 8256 ports', [
    ['UCRREG1', 'control register 1; kept, not used here'],
    ['UCRREG2', 'control register 2'],
    ['UCRREG3', 'control register 3'],
    ['UMODEREG', 'port 2 mode: 00H ADC in, 03H DAC out'],
    ['UPORT1CTL', 'port 1 direction, 1 makes a line an output'],
    ['UIRQEN', 'interrupt enable; bit 0 is timer 1'],
    ['UIRQADR', 'interrupt acknowledge; a read clears them'],
    ['URCVBUF', 'receive buffer; unused in the simulator'],
    ['UPORT1', 'port 1 data'],
    ['UPORT2', 'port 2 data: DAC out, ADC in'],
    ['UTIMER1', 'timer 1; counts down while UIRQEN bit 0 = 1'],
    ['UTIMER2', 'timer 2; unused in the simulator'],
    ['UTIMER3', 'timer 3; unused in the simulator'],
    ['UTIMER4', 'timer 4; unused in the simulator'],
    ['UTIMER5', 'timer 5; unused in the simulator'],
    ['USTATUS', 'status; reads back what was written'],
  ]],
  ['INT 28H services: the number goes in AH', [
    ['READ', 'the simulator does nothing'],
    ['READLN', 'the simulator does nothing'],
    ['WRITE', 'CX bytes from DS:DI; device BL on the board'],
    ['WRITLN', 'as WRITE in the simulator'],
    ['EXIT', 'back to the PAT monitor'],
    ['PERR', 'not in the simulator'],
    ['AHEXTO', 'not in the simulator'],
    ['ADECTO', 'not in the simulator'],
    ['TOAHEX', 'not in the simulator'],
    ['TOADEC', 'not in the simulator'],
    ['RDCHAR', 'not in the simulator'],
    ['RDBYTE', 'not in the simulator'],
    ['WRCHAR', 'the character in AL'],
    ['WRBYTE', 'AL as two hex digits'],
    ['GETIN', 'the next key in AL, FFH if there is none'],
    ['WT1MS', 'waits 1 ms during Run'],
    ['WTNMS', 'waits BX ms during Run'],
    ['CRLF', 'a new line'],
    ['CLRSCR', 'clears the display'],
    ['LEDON', 'the simulator does nothing'],
    ['LEDOFF', 'the simulator does nothing'],
    ['TONE', 'BX Hz (0: off), waits CX ms in Run; sim only'],
    ['NOTOFF', 'stops the tone; simulator only'],
  ]],
];

// Lines of 72 characters at most: the editor shows about 70 at 1366 px.
const PATCALLS_INC_NOTE = [
  '; PATCALLS.INC (built-in): workbench86\'s own definitions of the',
  '; names INCLUDE PATCALLS.INC brings in: the PAT monitor\'s INT 28H',
  '; services and the board\'s ports. This is not the board maker\'s or',
  '; the course\'s file. It is written from workbench86\'s own table each',
  '; time it opens. Read-only.'
];

// A value as the assembler reads it: hex with H, and a 0 in front of a letter.
function patcallsHex(v) {
  let h = v.toString(16).toUpperCase();
  return (/^[A-F]/.test(h) ? '0' : '') + h + 'H';
}

function patcallsIncText() {
  let out = PATCALLS_INC_NOTE.slice();
  for (let [title, names] of PATCALLS_GROUPS) {
    out.push('');
    for (let l of title.split('\n')) out.push('; ' + l);
    for (let [name, what] of names) {
      let val = patcallsHex(PATCALLS[name]);
      out.push((name.padEnd(10) + 'EQU  ' + val).padEnd(26) + '; ' + what);
    }
  }
  return out.join('\n') + '\n';
}

// The line of a name in that text, from 1; 0 when it is not there.
function patcallsIncLine(name) {
  let u = String(name).toUpperCase(), lines = patcallsIncText().split('\n');
  for (let i = 0; i < lines.length; i++) if (lines[i].split(/\s/)[0] === u) return i + 1;
  return 0;
}
