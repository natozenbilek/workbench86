// Guide Data: HTML content for ISA reference tabs

const GUIDE_HTML = {
overview: `<h3>Overview</h3>
<p>workbench86 is an 8086 real-mode assembler, simulator and debugger for the DIGIAC 2000 lab trainer.</p>
<p class="guide-note">The 28 lab assignments, PA01 to PA29 (there is no PA18), and the demo, hardware and script programs are in the file explorer.</p>

<h4>Debugging</h4>
<p>Press <code>Ctrl+Enter</code> to assemble. <strong>Step</strong> runs one instruction, <strong>&larr;</strong> (Back) undoes it, and <strong>&rarr;</strong> (Fwd) does it again. <strong>Run</strong> runs until a breakpoint, <code>HLT</code>, <code>EXIT</code> or an error, such as a divide error. While it runs, the button reads <strong>Pause</strong>: press it to stop sooner. One Back undoes a whole Run.</p>
<p>When an interrupt is due, Step takes the interrupt instead of the next instruction.</p>
<p>A <strong>breakpoint</strong> stops Run when the program reaches its line, before that line runs. Click a line number of an <code>.asm</code> file, or press <code>F9</code> on a line, to set or remove one. Each file keeps its own breakpoints, also after a reload.</p>
<p>What the program sends to the ports shows in the LEDs card, the I/O Log and its timeline, the PAT Display card and the Ports tab of Settings.</p>
<p>The <strong>&#9662;</strong> beside Step has bigger steps. Each item except Back out is one step: one Back undoes it. The lines of the loop the program is in have a green bar beside their numbers.</p>
<table><tr><th>Item</th><th>What it does</th></tr>
<tr><td><strong>Step over</strong> (<code>F10</code>)</td><td>Runs the <code>CALL</code> on the next line until it returns</td></tr>
<tr><td><strong>Step out</strong> (<code>Shift+F11</code>)</td><td>Runs until the <code>CALL</code> you are in returns</td></tr>
<tr><td><strong>Back out</strong></td><td>Goes back to before the <code>CALL</code> you are in</td></tr>
<tr><td><strong>Next iteration</strong></td><td>Runs the loop you are in until it starts again, or until it ends</td></tr>
<tr><td><strong>To the loop's end</strong></td><td>Runs until the program leaves that loop</td></tr></table>
<p>The lines from a comment <code>;@step</code> to a comment <code>;@end</code> are a <strong>region</strong>: when the program comes to it, Step runs it as one step. A breakpoint on one of its lines lets you step through it. <code>;@step changes AX DS:1000H..1001H</code> lists what the region may change, and after the step the status bar names anything else it changed.</p>

<h4>High-Level Language Support</h4>
<p>Open a <code>.c</code>, <code>.cpp</code>, <code>.py</code>, <code>.java</code> or <code>.go</code> file and click <strong>Translate to ASM</strong>. Supported constructs: variable declarations, endless loops, port output (<code>outport</code>), delays (<code>delay_ms</code>), adding or subtracting 1, and shifts. It reads what is inside <code>main</code>. A line there that it cannot translate exactly, such as <code>a = a * 3</code>, becomes a <code>;</code> comment, and so does every line of an <code>if</code>, an <code>else</code> or a loop with a condition; the status bar says how many there are.</p>

<h4>Uploading to the Board</h4>
<p>The board is PAT, the 80286 CPU board of the DIGIAC 2000. It connects to the computer through a USB to RS-232 converter.</p>
<p>Upload with Chrome or Edge. Click <strong>Device</strong> and pick the converter's port. Press PAT RESET on the board and wait for <code>PAT:</code> in the terminal. Then click <strong>Upload and Run</strong>. Press PAT RESET before every upload.</p>

<h4>The Simulated Machine</h4>
<table><tr><th>Parameter</th><th>Value</th></tr>
<tr><td>CPU</td><td>A subset of 8086 real mode, with the 80186 forms <code>PUSHA</code>, <code>POPA</code>, shifts by a number (<code>SHL AL,4</code>) and <code>IMUL BX,10</code>, which the board's 80286 runs. Cycles are counted in 80286 clocks</td></tr>
<tr><td>Memory</td><td>1 MB (20-bit addressing, segment:offset)</td></tr>
<tr><td>User segment</td><td>CS=DS=SS=ES=0080H &rarr; physical base 00800H, set by Assemble</td></tr>
<tr><td>Code origin</td><td>ORG 0100H &rarr; physical 00900H</td></tr>
<tr><td>Stack</td><td>SP=FFF0H (descending). On the board, SS = 0F80H and SP = 0800H</td></tr>
<tr><td>I/O</td><td>Port-mapped, with <code>IN</code> and <code>OUT</code>: the Intel 8256 MUART at 80H to 9EH, the interrupt controller at 40H and 42H. The simulator uses only <code>20H</code> written to 40H. Other values sent to the controller are kept, but they change nothing</td></tr>
<tr><td>Interrupts</td><td>INT 28H (PAT monitor calls, served by the simulator), INT 25H (timer 1)</td></tr></table>

<h4>Keyboard Shortcuts</h4>
<table><tr><th>Key</th><th>Action</th></tr>
<tr><td><code>Ctrl+Enter</code></td><td>Assemble and load, or Translate to ASM on a high level tab</td></tr>
<tr><td><code>Ctrl+S</code></td><td>Download the open file, or save it in the folder when it is a file of a folder used as My files</td></tr>
<tr><td><code>Ctrl+Z</code> / <code>Ctrl+Y</code> or <code>Ctrl+Shift+Z</code></td><td>Undo / redo, in the editor</td></tr>
<tr><td><code>Ctrl+F</code></td><td>Find and replace, from the editor</td></tr>
<tr><td><code>F8</code> / <code>Shift+F8</code></td><td>Next / previous line marked by the check while typing, in an <code>.asm</code> tab</td></tr>
<tr><td><code>Cmd+click</code> on a Mac, <code>Ctrl+click</code> elsewhere</td><td>Go to where the name is defined; on <code>INCLUDE PATCALLS.INC</code> or a PATCALLS name, open PATCALLS.INC (built-in)</td></tr>
<tr><td><code>Enter</code> / <code>Shift+Enter</code> in the find box</td><td>Next / previous match</td></tr>
<tr><td><code>Tab</code></td><td>Move to the next tab stop (every 8 columns), indent the selected lines by 8, or accept the ghost completion</td></tr>
<tr><td><code>Alt+Down</code> / <code>Alt+Up</code> while the ghost completion shows</td><td>Show the next / previous word that fits, when more than one does (<code>AD</code>: <code>ADD</code>, then <code>ADC</code>)</td></tr>
<tr><td><code>Shift+Tab</code></td><td>Take the line, or the selected lines, back to the previous tab stop</td></tr>
<tr><td><code>Backspace</code> in the blanks at the start of a line</td><td>Go back to the previous tab stop</td></tr>
<tr><td><code>Escape</code>, then <code>Tab</code> or <code>Shift+Tab</code></td><td>Leave the editor</td></tr>
<tr><td><code>Enter</code> / <code>Shift+Enter</code></td><td>New line at the indentation of the line above (the code column after a label) / at the left edge</td></tr>
<tr><td><code>Ctrl+Shift+P</code></td><td>Command palette</td></tr>
<tr><td><code>F1</code></td><td>Open or close the ISA reference guide</td></tr>
<tr><td><code>?</code></td><td>Keyboard shortcut list, when the focus is not in the editor or a text box and no program runs (while one runs, <code>?</code> goes to it)</td></tr>
<tr><td><code>Escape</code></td><td>Close the open dialog, the find bar, the palette, a context menu or the ghost completion. On the tabs and buttons of the panel under the editor, and in Problems, go back to the editor</td></tr>
<tr><td><code>Alt+1</code> / <code>Alt+2</code> / <code>Alt+3</code></td><td>Focus the Explorer (showing it if hidden), the editor, the Debug panel (showing it if hidden)</td></tr>
<tr><td>Up and down arrows</td><td>Move through the Explorer or the rows of Problems, or scroll the focused Debug panel</td></tr>
<tr><td>Left and right arrows in the Explorer</td><td>Close or open a folder, or move to the parent folder or the first item</td></tr>
<tr><td>Left and right arrows on the Terminal and Problems tabs</td><td>Switch between the two tabs</td></tr>
<tr><td><code>Enter</code></td><td>Open the selected file in the Explorer. On a row of Problems, go to its line. In the Memory card it does View, in the Watch card Add, in the terminal input Send. On a card's header in the Debug panel, <code>Enter</code> or <code>Space</code> opens or closes the card</td></tr>
<tr><td><code>F2</code> / <code>Del</code></td><td>Rename or delete the selected file in My files</td></tr>
<tr><td>Click a line number</td><td>Toggle a breakpoint (each file has its own)</td></tr>
<tr><td><code>F9</code> in the editor</td><td>Toggle a breakpoint on the cursor's line, and say the file's breakpoints in the status bar</td></tr>
<tr><td><code>F11</code></td><td>Step: one instruction, or the interrupt that is due</td></tr>
<tr><td><code>F10</code></td><td>Step over: run a <code>CALL</code> or an interrupt until it returns</td></tr>
<tr><td><code>Shift+F11</code></td><td>Step out: run until the <code>CALL</code> or interrupt you are in returns</td></tr></table>
<p>On a Mac, <code>Cmd</code> works in place of <code>Ctrl</code> for Enter, S, Z, Y and F (find), and <code>Alt</code> is <code>Option</code>; <code>F10</code> and <code>F11</code> need <code>Fn</code>, unless the function keys are set to work as such. The command palette needs <code>Ctrl</code>. Go to definition is <code>Cmd+click</code> on a Mac, where <code>Ctrl+click</code> is the right button. On the How to use page, the arrow keys, Space, Page Up, Page Down, Home and End move between slides, <code>F</code> starts or ends Present, and <code>Esc</code> ends it.</p>`,

registers: `<h3>Registers</h3>

<h4>General Purpose (16-bit, split into 8-bit halves)</h4>
<table><tr><th>16-bit</th><th>High</th><th>Low</th><th>Common Use</th></tr>
<tr><td><code>AX</code></td><td><code>AH</code></td><td><code>AL</code></td><td>Accumulator, I/O, INT function number</td></tr>
<tr><td><code>BX</code></td><td><code>BH</code></td><td><code>BL</code></td><td>Base register, addressing (<code>[BX]</code>, <code>XLAT</code>)</td></tr>
<tr><td><code>CX</code></td><td><code>CH</code></td><td><code>CL</code></td><td>Counter (LOOP, REP, shifts)</td></tr>
<tr><td><code>DX</code></td><td><code>DH</code></td><td><code>DL</code></td><td>Data, MUL/DIV high word, I/O port</td></tr></table>

<h4>Index &amp; Pointer</h4>
<table><tr><th>Reg</th><th>Use</th></tr>
<tr><td><code>SI</code></td><td>Source index (string ops, general addressing)</td></tr>
<tr><td><code>DI</code></td><td>Destination index (string ops, general addressing)</td></tr>
<tr><td><code>SP</code></td><td>Stack pointer (auto-managed by PUSH/POP/CALL/RET)</td></tr>
<tr><td><code>BP</code></td><td>Base pointer (stack frame access, defaults to SS)</td></tr></table>

<h4>Segment Registers</h4>
<table><tr><th>Reg</th><th>After Assemble</th><th>Use</th></tr>
<tr><td><code>CS</code></td><td>0080H</td><td>Code segment</td></tr>
<tr><td><code>DS</code></td><td>0080H</td><td>Data segment (default for MOV/arithmetic)</td></tr>
<tr><td><code>SS</code></td><td>0080H</td><td>Stack segment (default for BP-based addressing)</td></tr>
<tr><td><code>ES</code></td><td>0080H</td><td>Extra segment (string destination)</td></tr></table>

<p class="guide-note">Assemble and Import set the four to 0080H and SP to FFF0H, stop Timer 1 and clear a pending interrupt. Reset assembles the editor's text again, also after an Import; with an error in the text it changes no register. Before the first Assemble the panel shows CS, ES and SP as 0000H. On the board, CS = DS = 0080H, but SS = 0F80H and SP = 0800H. A program that uses the stack can load the board's values itself, so that it runs the same in both. SS takes no number directly, so load it through a register: <code>MOV AX,0F80H</code>, <code>MOV SS,AX</code>, <code>MOV SP,0800H</code>.</p>
<p class="guide-note"><strong>Physical address</strong> = segment &times; 16 + offset.<br>
Example: DS:1000H &rarr; 0080H &times; 16 + 1000H = 01800H</p>

<h4>FLAGS Register</h4>
<table><tr><th>Bit</th><th>Flag</th><th>Name</th><th>Set When</th></tr>
<tr><td>0</td><td><code>CF</code></td><td>Carry</td><td>Unsigned overflow / borrow from MSB</td></tr>
<tr><td>2</td><td><code>PF</code></td><td>Parity</td><td>Low byte of result has even parity</td></tr>
<tr><td>4</td><td><code>AF</code></td><td>Aux Carry</td><td>Carry from bit 3 (BCD operations)</td></tr>
<tr><td>6</td><td><code>ZF</code></td><td>Zero</td><td>Result is zero</td></tr>
<tr><td>7</td><td><code>SF</code></td><td>Sign</td><td>Result is negative (MSB = 1)</td></tr>
<tr><td>8</td><td><code>TF</code></td><td>Trap</td><td>Single-step mode on the processor. The simulator keeps the bit but never traps</td></tr>
<tr><td>9</td><td><code>IF</code></td><td>Interrupt</td><td>Hardware interrupts enabled (STI)</td></tr>
<tr><td>10</td><td><code>DF</code></td><td>Direction</td><td>String ops decrement SI/DI (STD)</td></tr>
<tr><td>11</td><td><code>OF</code></td><td>Overflow</td><td>Signed overflow</td></tr></table>`,

instructions: `<h3>Instruction Set</h3>

<h4>Data Movement</h4>
<table><tr><th>Instruction</th><th>Action</th></tr>
<tr><td><code>MOV dst, src</code></td><td>dst &larr; src</td></tr>
<tr><td><code>PUSH src</code></td><td>SP&minus;=2; [SS:SP] &larr; src</td></tr>
<tr><td><code>POP dst</code></td><td>dst &larr; [SS:SP]; SP+=2</td></tr>
<tr><td><code>PUSHA / POPA</code></td><td>PUSHA pushes AX, CX, DX, BX, SP, BP, SI, DI; POPA pops them in reverse and skips SP (80186)</td></tr>
<tr><td><code>PUSHF / POPF</code></td><td>Push / pop FLAGS register</td></tr>
<tr><td><code>XCHG a, b</code></td><td>Swap two registers, or a register and memory</td></tr>
<tr><td><code>LEA reg, [mem]</code></td><td>Load effective address (offset only)</td></tr>
<tr><td><code>IN AL/AX, port</code></td><td>Read a byte from the port (imm8, or DX: only DL counts) into AL. <code>IN AX,port</code> sets AH to 00H</td></tr>
<tr><td><code>OUT port, AL/AX</code></td><td>Write AL to the port (imm8, or DX: only DL counts). With AX only AL is written. A value goes through AL: <code>MOV AL,01H</code>, then <code>OUT UIRQEN,AL</code></td></tr>
<tr><td><code>XLAT / XLATB</code></td><td>AL &larr; [BX + AL] (table lookup)</td></tr>
<tr><td><code>CBW</code></td><td>Sign-extend AL &rarr; AX</td></tr>
<tr><td><code>CWD</code></td><td>Sign-extend AX &rarr; DX:AX</td></tr>
<tr><td><code>LAHF / SAHF</code></td><td>Load / Store AH from/to FLAGS low byte</td></tr></table>

<h4>Arithmetic</h4>
<table><tr><th>Instruction</th><th>Action and flags</th></tr>
<tr><td><code>ADD / SUB</code></td><td>CF ZF SF OF PF AF</td></tr>
<tr><td><code>ADC / SBB</code></td><td>Add / subtract with the carry (CF) as well. CF ZF SF OF PF AF</td></tr>
<tr><td><code>INC / DEC</code></td><td>ZF SF OF PF AF (not CF)</td></tr>
<tr><td><code>MUL src</code></td><td>Unsigned: AL&times;src &rarr; AX (byte) or AX&times;src &rarr; DX:AX (word)</td></tr>
<tr><td><code>IMUL src</code></td><td>Signed multiply, like MUL</td></tr>
<tr><td><code>IMUL r16, src, n</code></td><td>Signed: src&times;n &rarr; r16, CF=OF=1 if it does not fit (80186). <code>IMUL BX,10</code> is <code>IMUL BX,BX,10</code></td></tr>
<tr><td><code>DIV src</code></td><td>Unsigned: AX/src &rarr; AL quot, AH rem (byte) or DX:AX/src (word)</td></tr>
<tr><td><code>IDIV src</code></td><td>Signed divide</td></tr>
<tr><td><code>NEG dst</code></td><td>Two's complement negate (dst = 0 &minus; dst)</td></tr>
<tr><td><code>CMP a, b</code></td><td>Flags from a&minus;b (result discarded)</td></tr>
<tr><td><code>DAA / DAS</code></td><td>BCD adjust after add / subtract</td></tr>
<tr><td><code>AAA / AAS</code></td><td>ASCII adjust after add / subtract</td></tr>
<tr><td><code>AAM / AAD</code></td><td>ASCII adjust after multiply / before divide</td></tr></table>

<h4>Logic &amp; Shifts</h4>
<table><tr><th>Instruction</th><th>Notes</th></tr>
<tr><td><code>AND / OR / XOR</code></td><td>CF=OF=0 after logic ops</td></tr>
<tr><td><code>NOT dst</code></td><td>Bitwise complement (flags unchanged)</td></tr>
<tr><td><code>TEST a, b</code></td><td>Flags from a AND b (no store). A register with a register or memory, or a number with a register or memory; <code>BYTE PTR</code> or <code>WORD PTR</code> gives the size in memory (without one, a word)</td></tr>
<tr><td><code>SHL / SHR</code></td><td>Shift left / logical shift right by 1, CL or a number (<code>SHL AL,4</code>, 80186)</td></tr>
<tr><td><code>SAR</code></td><td>Arithmetic shift right (preserves sign)</td></tr>
<tr><td><code>ROL / ROR</code></td><td>Rotate left / right</td></tr>
<tr><td><code>RCL / RCR</code></td><td>Rotate through carry left / right</td></tr></table>

<h4>String Operations</h4>
<table><tr><th>Instruction</th><th>Action</th></tr>
<tr><td><code>MOVSB / MOVSW</code></td><td>[DS:SI] &rarr; [ES:DI], adjust SI &amp; DI</td></tr>
<tr><td><code>STOSB / STOSW</code></td><td>AL/AX &rarr; [ES:DI], adjust DI</td></tr>
<tr><td><code>LODSB / LODSW</code></td><td>[DS:SI] &rarr; AL/AX, adjust SI</td></tr>
<tr><td><code>CMPSB / CMPSW</code></td><td>Compare [DS:SI] with [ES:DI], set flags</td></tr>
<tr><td><code>SCASB / SCASW</code></td><td>Compare AL/AX with [ES:DI], set flags</td></tr>
<tr><td><code>REP</code></td><td>Repeat CX times (MOVSB/W, STOSB/W, LODSB/W)</td></tr>
<tr><td><code>REPE / REPZ</code></td><td>Repeat while ZF=1 (CMPSB/W, SCASB/W)</td></tr>
<tr><td><code>REPNE / REPNZ</code></td><td>Repeat while ZF=0 (CMPSB/W, SCASB/W)</td></tr>
<tr><td><code>LOCK</code></td><td>Before an instruction: keep the bus for it. No effect with one processor</td></tr></table>
<p class="guide-note">Write the B or W form. <code>MOVS</code>, <code>STOS</code>, <code>LODS</code>, <code>CMPS</code> and <code>SCAS</code> without it are not taken as instructions.</p>
<p class="guide-note"><code>CLD</code> &rarr; SI/DI increment; <code>STD</code> &rarr; SI/DI decrement.</p>

<h4>Control Flow</h4>
<table><tr><th>Instruction</th><th>Condition</th></tr>
<tr><td><code>JMP label</code></td><td>Unconditional (short or near; <code>JMP SHORT label</code> is the short one or an error)</td></tr>
<tr><td><code>JMP reg/mem</code> &middot; <code>CALL reg/mem</code></td><td>To the address a 16-bit register or a word in memory holds: <code>JMP BX</code>, <code>CALL TABLE[BX]</code>. A bare label is the place itself: write <code>[TABLE]</code> to read it</td></tr>
<tr><td><code>JZ / JE</code> &middot; <code>JNZ / JNE</code></td><td>ZF=1 / ZF=0</td></tr>
<tr><td><code>JC / JB / JNAE</code> &middot; <code>JNC / JAE / JNB</code></td><td>CF=1 / CF=0</td></tr>
<tr><td><code>JBE / JNA</code> &middot; <code>JA / JNBE</code></td><td>CF=1 or ZF=1 / CF=0 and ZF=0</td></tr>
<tr><td><code>JS</code> &middot; <code>JNS</code></td><td>SF=1 / SF=0</td></tr>
<tr><td><code>JO</code> &middot; <code>JNO</code></td><td>OF=1 / OF=0</td></tr>
<tr><td><code>JP / JPE</code> &middot; <code>JNP / JPO</code></td><td>PF=1 / PF=0</td></tr>
<tr><td><code>JL / JNGE</code> &middot; <code>JGE / JNL</code></td><td>SF&ne;OF / SF=OF</td></tr>
<tr><td><code>JLE / JNG</code> &middot; <code>JG / JNLE</code></td><td>ZF=1 or SF&ne;OF / ZF=0 and SF=OF</td></tr>
<tr><td><code>CALL / RET</code></td><td>Subroutine call / return</td></tr>
<tr><td><code>LOOP label</code></td><td>CX&minus;&minus;; jump if CX&ne;0</td></tr>
<tr><td><code>LOOPZ / LOOPNZ</code></td><td>+ ZF=1 / ZF=0 condition</td></tr>
<tr><td><code>JCXZ label</code></td><td>Jump if CX=0</td></tr>
<tr><td><code>INT n</code></td><td>Software interrupt</td></tr>
<tr><td><code>IRET</code></td><td>Return from interrupt</td></tr>
<tr><td><code>HLT</code></td><td>Halt. With IF=1 and the timer's interrupt on (<code>UIRQEN</code> bit 0), the simulator waits up to 100 counts for timer 1 to reach 0, then goes on into its <code>INT 25H</code> handler when that vector is set; else the program stops. On the board any enabled interrupt wakes it</td></tr></table>

<h4>Flag Control</h4>
<table><tr><th>Instruction</th><th>Action</th></tr>
<tr><td><code>CLC / STC / CMC</code></td><td>Clear / Set / Complement carry</td></tr>
<tr><td><code>CLD / STD</code></td><td>Clear / Set direction flag</td></tr>
<tr><td><code>CLI / STI</code></td><td>Clear / Set interrupt flag</td></tr>
<tr><td><code>NOP</code></td><td>No operation</td></tr></table>`,

addressing: `<h3>Addressing &amp; Directives</h3>

<h4>Addressing Modes</h4>
<table><tr><th>Mode</th><th>Syntax</th><th>Example</th></tr>
<tr><td>Register</td><td><code>reg</code></td><td><code>MOV AX, BX</code></td></tr>
<tr><td>Immediate</td><td><code>imm</code></td><td><code>MOV AL, 42H</code></td></tr>
<tr><td>Direct</td><td><code>[addr]</code></td><td><code>MOV AX, [1000H]</code></td></tr>
<tr><td>Register indirect</td><td><code>[BX]</code> <code>[SI]</code> <code>[DI]</code></td><td><code>MOV AL, [BX]</code></td></tr>
<tr><td>Based</td><td><code>[BX+disp]</code> <code>[BP+disp]</code></td><td><code>MOV AX, [BP+4]</code></td></tr>
<tr><td>Indexed</td><td><code>[SI+disp]</code> <code>[DI+disp]</code></td><td><code>MOV AL, [SI+2]</code></td></tr>
<tr><td>Based+Indexed</td><td><code>[BX+SI]</code> <code>[BP+DI]</code> etc.</td><td><code>MOV AX, [BX+SI+4]</code></td></tr>
<tr><td>Segment override</td><td><code>ES:[addr]</code></td><td><code>MOV AL, ES:[DI]</code></td></tr>
<tr><td>Symbolic indexed</td><td><code>label[BX]</code></td><td><code>MOV AL, TABLE[BX]</code></td></tr></table>
<p class="guide-note">A label without brackets is its address. <code>MOV AX,TABLE</code> loads TABLE's address, as <code>MOV AX,OFFSET TABLE</code> does. <code>MOV AX,[TABLE]</code> reads memory: the word at TABLE.</p>

<h4>Size Specifiers</h4>
<table><tr><th>Keyword</th><th>Effect</th></tr>
<tr><td><code>BYTE PTR</code></td><td>Force 8-bit memory access</td></tr>
<tr><td><code>WORD PTR</code></td><td>Force 16-bit memory access</td></tr>
<tr><td><code>OFFSET label</code></td><td>Resolve label to its numeric address (immediate)</td></tr></table>

<h4>Assembler Directives</h4>
<table><tr><th>Directive</th><th>Syntax</th><th>Description</th></tr>
<tr><td><code>ORG</code></td><td><code>ORG 0100H</code></td><td>Set assembly origin address (default: 0100H)</td></tr>
<tr><td><code>EQU</code></td><td><code>NAME EQU value</code></td><td>Define a named constant</td></tr>
<tr><td><code>DB</code></td><td><code>DB 41H,'Hello',0</code></td><td>Define byte(s): numbers, strings, or mixed</td></tr>
<tr><td><code>DW</code></td><td><code>DW 1234H, 5678H</code></td><td>Define word(s) (16-bit, little-endian)</td></tr>
<tr><td><code>DUP</code>, <code>?</code></td><td><code>DB 8 DUP(0), ?</code></td><td>Repeat a list; <code>?</code> is a byte or word left at 0</td></tr>
<tr><td><code>INCLUDE</code></td><td><code>INCLUDE PATCALLS.INC</code></td><td>The board's assembler reads the port and function names from the file. Here the names are built in and the line changes nothing; any other name after <code>INCLUDE</code> is an error</td></tr>
<tr><td><code>END</code></td><td><code>END</code></td><td>Mark end of source file</td></tr></table>

<h4>Numeric Formats</h4>
<table><tr><th>Format</th><th>Example</th><th>Value</th></tr>
<tr><td>Decimal</td><td><code>42</code></td><td>42</td></tr>
<tr><td>Hex (H suffix)</td><td><code>0FFH</code></td><td>255</td></tr>
<tr><td>Binary (B suffix, 4+ digits)</td><td><code>10110110B</code></td><td>182 (B6H)</td></tr>
<tr><td>Char literal</td><td><code>'A'</code></td><td>65 (41H)</td></tr>
<tr><td>Current address</td><td><code>$</code></td><td>Address of the current instruction, in an expression (<code>MOV AX,$</code>). Not a jump target: write <code>HERE: JMP HERE</code></td></tr>
<tr><td>Expressions</td><td><code>OFFSET MSG + 3</code></td><td>Evaluated at assembly time</td></tr>
<tr><td>MASM operators</td><td><code>NOT 80H AND 0FFH</code></td><td>MOD SHL SHR AND OR XOR NOT HIGH LOW</td></tr></table>
<p class="guide-note">A number that starts with 0 is hex: <code>0100</code> is 100H (256), not one hundred. A binary number needs four digits or more: write <code>0011B</code>, not <code>11B</code>, which is read as the hex number 11BH.</p>

<h4>PATCALLS.INC Constants</h4>
<p>On the board, <code>INCLUDE PATCALLS.INC</code> defines the port addresses and the INT 28H function numbers as EQU constants, so you can write <code>OUT UPORT1, AL</code> instead of <code>OUT 90H, AL</code>. The simulator knows the names with or without the line.</p>
<table><tr><th>Constant</th><th>Value</th><th>Meaning</th></tr>
<tr><td><code>UCRREG1</code></td><td>80H</td><td>Control register 1 (kept; the simulator does not use it)</td></tr>
<tr><td><code>UMODEREG</code></td><td>86H</td><td>Port 2 mode (03H=DAC, 00H=ADC)</td></tr>
<tr><td><code>UPORT1CTL</code></td><td>88H</td><td>Port 1 direction (bit=1 &rarr; output)</td></tr>
<tr><td><code>UIRQEN</code></td><td>8AH</td><td>IRQ enable (bit 0 = Timer 1)</td></tr>
<tr><td><code>UPORT1</code></td><td>90H</td><td>Port 1 data</td></tr>
<tr><td><code>UPORT2</code></td><td>92H</td><td>Port 2 data</td></tr>
<tr><td><code>UTIMER1</code></td><td>94H</td><td>Timer 1 start value; it counts down to 0 while <code>UIRQEN</code> bit 0 is set</td></tr>
<tr><td><code>EXIT</code></td><td>04H</td><td>Return to monitor</td></tr>
<tr><td><code>WRCHAR</code></td><td>0CH</td><td>Write character in AL</td></tr>
<tr><td><code>WRBYTE</code></td><td>0DH</td><td>Write AL as hex</td></tr>
<tr><td><code>TONE</code></td><td>15H</td><td>Sound BX Hz until <code>NOTOFF</code> or a <code>TONE</code> with BX = 0; the program waits CX ms during Run (simulator only)</td></tr>
<tr><td><code>CLRSCR</code></td><td>12H</td><td>Clear display</td></tr></table>`,

io_ports: `<h3>I/O Ports &amp; Peripherals</h3>

<h4>MUART 8256 Port Map</h4>
<table><tr><th>Port</th><th>Addr</th><th>R/W</th><th>Function</th></tr>
<tr><td><code>UCRREG1</code></td><td>80H</td><td>W</td><td>Control register 1. On the board it selects the timer clock; the simulator keeps the value but does not use it: its timer counts instructions</td></tr>
<tr><td><code>UCRREG2</code></td><td>82H</td><td>W</td><td>Control register 2</td></tr>
<tr><td><code>UCRREG3</code></td><td>84H</td><td>W</td><td>Control register 3</td></tr>
<tr><td><code>UMODEREG</code></td><td>86H</td><td>R/W</td><td>Mode: 00H=ADC input, 03H=DAC output</td></tr>
<tr><td><code>UPORT1CTL</code></td><td>88H</td><td>R/W</td><td>Port 1 direction (bit=1 &rarr; output)</td></tr>
<tr><td><code>UIRQEN</code></td><td>8AH</td><td>W</td><td>IRQ enable (bit 0 = Timer 1)</td></tr>
<tr><td><code>UIRQADR</code></td><td>8CH</td><td>R</td><td>Interrupt acknowledge: in the simulator a read returns 00H and clears every pending request</td></tr>
<tr><td><code>UPORT1</code></td><td>90H</td><td>R/W</td><td>Port 1 data (8-bit)</td></tr>
<tr><td><code>UPORT2</code></td><td>92H</td><td>R/W</td><td>Port 2 data (DAC output / ADC input)</td></tr>
<tr><td><code>UTIMER1</code></td><td>94H</td><td>W</td><td>Timer 1 start value; it counts down to 0 while <code>UIRQEN</code> bit 0 is set</td></tr></table>

<h4>Port 1 Bit Assignments (90H)</h4>
<table><tr><th>Bit</th><th>Name</th><th>Dir</th><th>Function</th></tr>
<tr><td>PB0</td><td>EN</td><td>Out</td><td>DAC enable (active low). The simulator ignores it: the DAC follows Port 2 in mode 03H</td></tr>
<tr><td>PB1</td><td>WR</td><td>Out</td><td>ADC start conversion (falling edge)</td></tr>
<tr><td>PB2</td><td>BSY</td><td>In</td><td>ADC busy (0=converting, 1=done)</td></tr>
<tr><td>PB3</td><td>RD</td><td>Out</td><td>ADC read enable (active low)</td></tr>
<tr><td>PB4</td><td>DSC</td><td>In</td><td>Disk encoder pulse (motor speed)</td></tr>
<tr><td>PB5</td><td>PZO</td><td>Out</td><td>Piezo sounder on/off</td></tr>
<tr><td>PB6</td><td>UTX</td><td>Out</td><td>Ultrasonic transmitter</td></tr>
<tr><td>PB7</td><td>URX</td><td>In</td><td>Ultrasonic receiver (0=object detected). The simulator has no object: it reads 1</td></tr></table>

<h4>Peripherals</h4>
<table><tr><th>Peripheral</th><th>Control</th><th>Notes</th></tr>
<tr><td><strong>LED Bar (P1)</strong></td><td>UPORT1 bits 0 to 7</td><td>8 LEDs, active when direction=output. Drawn in the LEDs card</td></tr>
<tr><td><strong>LED Bar (P2)</strong></td><td>UPORT2 bits 0 to 7</td><td>Active unless UMODEREG=00H (ADC input); in DAC mode (UMODEREG=03H) they show the DAC value. Drawn in the LEDs card</td></tr>
<tr><td><strong>DC Motor</strong></td><td>UPORT2 (DAC)</td><td>UMODEREG=03H; 00 to FF sets the speed. The simulator has no RPM: above 0AH the encoder bit DSC (PB4) changes: with the DAC at FFH, once every 2 reads of UPORT1; at 0BH, once every 46</td></tr>
<tr><td><strong>Potentiometer</strong></td><td>UPORT2 (ADC)</td><td>UMODEREG=00H; 0 to 255 on the board. The simulator has no knob: it always reads 80H</td></tr>
<tr><td><strong>Piezo</strong></td><td>UPORT1 bit 5</td><td>On the board, toggle PZO through <code>UPORT1</code> in a delay loop, as the songs in <code>scripts/</code> do. <code>INT 28H</code> <code>TONE</code> works in the simulator only</td></tr>
<tr><td><strong>Ultrasonic</strong></td><td>UPORT1 bits 6 and 7</td><td>UTX=transmit, URX=receive. The simulator has no object in front</td></tr>
<tr><td><strong>Optical Link</strong></td><td>UPORT2 read</td><td>On the board, blocked &rarr; a lower ADC value. The simulator has no control for it: never blocked</td></tr>
<tr><td><strong>Timer</strong></td><td>UTIMER1 + UIRQEN</td><td>Fires INT 25H once when it counts down to 0, then stays at 0 until the next write</td></tr></table>

<h4>ADC Read Sequence</h4>
<p>As <code>pa19-pot-controls-motor.asm</code> does it:</p>
<ol>
<li>Set <code>UMODEREG</code> = 00H (ADC mode)</li>
<li>Set <code>UPORT1CTL</code> = 0AH: WR (bit 1) and RD (bit 3) are outputs</li>
<li>Write <code>UPORT1</code> = 02H: WR high, RD (bit 3) low, PZO at 0 &rarr; the ADC drives Port 2; RD stays low until the result is read</li>
<li>Write <code>UPORT1</code> = 00H, then 02H: WR low starts the conversion, then WR goes high again</li>
<li>Poll <code>UPORT1</code> bit 2 (BSY) until 1 (done)</li>
<li>Read <code>UPORT2</code> for the result (0 to 255; always 80H in the simulator); with RD high it reads 0</li>
<li>Write <code>UPORT1</code> with RD high again (08H)</li>
</ol>

<h4>DAC Write Sequence</h4>
<ol>
<li>Set <code>UMODEREG</code> = 03H (DAC mode)</li>
<li>Set <code>UPORT1CTL</code> = 0FFH (all output)</li>
<li>Write desired value to <code>UPORT2</code> (0 to 255)</li>
</ol>

<h4>PAT Monitor Calls (INT 28H)</h4>
<p>Set <code>AH</code> to the function number, then <code>INT 28H</code>.</p>
<p>Example: write the letter A, then end the program.</p>
<table><tr><th>Code</th><th>What it does</th></tr>
<tr><td><code>MOV AL,'A'</code></td><td>The character to write</td></tr>
<tr><td><code>MOV AH,WRCHAR</code></td><td>Function 0CH: write the character in AL</td></tr>
<tr><td><code>INT 28H</code></td><td>In the simulator, A appears in the PAT Display card</td></tr>
<tr><td><code>MOV AH,EXIT</code></td><td>Function 04H: end the program</td></tr>
<tr><td><code>INT 28H</code></td><td>The program stops and returns to the monitor</td></tr></table>
<table><tr><th>AH</th><th>Name</th><th>Action</th></tr>
<tr><td>02</td><td><code>WRITE</code></td><td>Write CX characters from DS:DI to device BL (see the board notes below). The simulator writes at most 256 to the PAT Display and ignores BL</td></tr>
<tr><td>04</td><td><code>EXIT</code></td><td>Halt &amp; return to monitor</td></tr>
<tr><td>0AH</td><td><code>RDCHAR</code></td><td>Not implemented. The step reports <code>unhandled</code> and execution goes on</td></tr>
<tr><td>0CH</td><td><code>WRCHAR</code></td><td>Write character in AL to display</td></tr>
<tr><td>0DH</td><td><code>WRBYTE</code></td><td>Write AL as 2-digit hex</td></tr>
<tr><td>0EH</td><td><code>GETIN</code></td><td>Get key &rarr; AL (FFH if none)</td></tr>
<tr><td>0FH</td><td><code>WT1MS</code></td><td>Wait 1 ms (in the simulator, during Run only)</td></tr>
<tr><td>10H</td><td><code>WTNMS</code></td><td>Wait BX milliseconds (in the simulator, during Run only)</td></tr>
<tr><td>11H</td><td><code>CRLF</code></td><td>Output newline</td></tr>
<tr><td>12H</td><td><code>CLRSCR</code></td><td>Clear display</td></tr>
<tr><td>15H</td><td><code>TONE</code></td><td>Piezo at BX Hz until <code>NOTOFF</code> or a <code>TONE</code> with BX = 0; the program waits CX ms during Run. Simulator only: the PAT monitor does not support it</td></tr>
<tr><td>16H</td><td><code>NOTOFF</code></td><td>Stop piezo tone. Simulator only</td></tr></table>

<h4>Board Notes (April 2026 Lab Sessions)</h4>
<p class="guide-note">These come from the April 2026 sessions on a real board. They are notes, not verified specs.</p>
<p><strong>Registers:</strong> on real hardware, INT 28H may clobber registers, especially DX. Save the registers you need before the call.</p>
<p><strong>TONE and NOTOFF:</strong> the PAT monitor does not support them. They exist only in the simulator. On the board, toggle the piezo through <code>UPORT1</code> in a delay loop.</p>
<p><strong>WRCHAR while connected:</strong> while the board is connected to the PC, <code>WRCHAR</code> text goes to the serial terminal, not to the 7-segment display.</p>
<p><strong>EXIT turns the LEDs off:</strong> the monitor resets the MUART ports on <code>EXIT</code>, so LEDs go off when a program exits. A program that must keep LEDs lit ends in a loop (<code>HERE: JMP HERE</code>) and is stopped with PAT RESET.</p>
<p><strong>Text on the keypad display:</strong> the monitor's <code>WRITE</code> call with device <code>DKD</code> (3):</p>
<ol>
<li><code>MOV DI, OFFSET MSG</code> and <code>MOV CX, 5</code> (text and length)</li>
<li><code>MOV BL, 3</code> (device <code>DKD</code>, the keypad display)</li>
<li><code>MOV AH, 2</code> (<code>WRITE</code>)</li>
<li><code>INT 28H</code></li>
</ol>
<p><code>KYDBUF</code> (<code>0000:047DH</code>) is the monitor's own display buffer. <code>INT USER</code> is the same as <code>INT 28H</code>: in <code>PATCALLS.INC</code>, <code>USER</code> is 40 decimal, which is 28H. <code>INT 40H</code> is a different interrupt. This route has not been checked on a board yet.</p>

<h4>Timer &amp; Interrupts</h4>
<ol>
<li>Write the start value to <code>UTIMER1</code> (94H)</li>
<li>Enable the timer's interrupt: <code>MOV AL,01H</code>, then <code>OUT UIRQEN,AL</code></li>
<li>Set interrupt vector at <code>0000:0094H</code> (INT 25H: 25H &times; 4 = 94H)</li>
<li><code>STI</code> to enable interrupts</li>
<li>The timer raises INT 25H when the count reaches 0, once: for the next one, write <code>UTIMER1</code> again</li>
</ol>
<p class="guide-note">On the board, send <code>20H</code> to the interrupt controller (port 40H) at the end of the handler to acknowledge the interrupt. The simulator clears a request when it takes it; there <code>20H</code> to 40H clears every pending request.</p>
<p class="guide-note">In the simulator the count goes down by 1 every 50 instructions while <code>UIRQEN</code> bit 0 is set, not with time, and stops at 0. A <code>HLT</code> with IF=1 moves it on by up to 100 at once. The real 8256 counts down continuously at 16 kHz or 1 kHz and turns the timer's interrupt off when it raises it (Intel 8256AH datasheet, order no. 230759-002, pages 3-151 and 3-158).</p>`
};
