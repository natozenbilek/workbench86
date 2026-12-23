// Lessons: what each step says, points at and waits for
//
// A lesson runs on the page itself (app/lessons/ui.js): a strip under the header
// says one thing to do, a ring marks where, and the student does it with the real
// button. A step:
//   say    what to do, one or two sentences; **word** is a name on the screen
//   at     what the ring marks until it is done (a place of LESSON_PLACES, ui.js)
//   ok     whether it is done, from the page's state s (lessonState, ui.js)
//   then   what to look at now that it is done, and look, the place the ring marks
//   needs  the steps before it (from 0) whose ok must still hold; when one does not
//          (the text put back), the lesson goes back to it
//   runs   the number MOV AL loads in the program the step runs: with another program
//          loaded, the strip asks for Assemble first
//   stray  a mistake that can be told from the state, [when, what to do]
// Text is [English, Turkish]. The words on the page are English in both.
// tests/lessons.test.js takes each lesson through the assembler and the CPU, so a
// change to its program that makes a sentence here wrong fails there.
const LESSONS = [{
  id: 'first',
  title: ['Your first program', 'İlk programınız'],
  file: 'PA01: Subtract byte',
  row: 'pa01-subtract-byte.asm',
  folder: 'assignments',
  steps: [
    {
      say: ['The example programs are in the Explorer. Open the folder **assignments**, then click **pa01-subtract-byte.asm**.',
        'Örnek programlar Explorer\'da durur. **assignments** klasörünü açın, sonra **pa01-subtract-byte.asm**\'ye tıklayın.'],
      at: 'file', ok: s => s.onFile && !s.edited && s.first === 0x80 && s.ic === 0, look: 'line6',
      then: ['The program is open. The blue bar marks the next instruction to run, MOV AL,80H. It has not run yet.',
        'Program açıldı. Mavi çubuk sıradaki komutu gösterir: MOV AL,80H. Bu komut henüz çalışmadı.'],
    },
    {
      say: ['Press **Step**. It runs one instruction, the marked one.',
        '**Step**\'e basın. Step tek bir komut çalıştırır: işaretli olanı.'],
      runs: 0x80, at: 'step', ok: s => s.ic === 1 && s.al === 0x80, look: 'ax',
      stray: [s => s.ic > 1, ['More than one instruction has run. Press **Reset** to start again, then press **Step** once.',
        'Birden fazla komut çalıştı. Başa dönmek için **Reset**\'e, sonra bir kez **Step**\'e basın.']],
      then: ['MOV put 80 in AL. AL is the right half of AX, so AX is 0080. The bar moved down to SUB, the next instruction.',
        'MOV, AL\'ye 80 yazdı. AL, AX\'in sağ yarısıdır; bu yüzden AX 0080 oldu. Çubuk da sıradaki komuta, SUB\'a indi.'],
    },
    {
      say: ['Press **← Back**. It undoes the last Step.',
        '**← Back**\'e basın. Back son Step\'i geri alır.'],
      runs: 0x80, at: 'back', ok: s => s.ic === 0 && s.fwd > 0, look: 'ax',
      then: ['AL is 00 again and the bar is back on MOV. When you miss what an instruction did, go back and run it again.',
        'AL yine 00 oldu, çubuk da MOV\'a döndü. Bir komutun ne yaptığını kaçırırsanız geri gelip yeniden çalıştırın.'],
    },
    {
      say: ['Press **Run**. It runs one instruction after another until the program ends.',
        '**Run**\'a basın. Run, program bitene kadar komutları arka arkaya çalıştırır.'],
      runs: 0x80, at: 'run', ok: s => s.halt, look: 'status',
      then: ['The program ended. The status bar says HALT and how many instructions ran: 6.',
        'Program bitti. Durum çubuğunda HALT ve kaç komut çalıştığı yazıyor: 6.'],
    },
    {
      say: ['Now change the program. On line 6, in the editor, make MOV AL,80H into **MOV AL,90H**.',
        'Şimdi programı değiştirin. Editörde, 6. satırdaki MOV AL,80H\'yi **MOV AL,90H** yapın.'],
      at: 'line6', ok: s => s.edited, look: 'line6',
      then: ['Your change is in the text only. The simulator still has the old program.',
        'Değişiklik şimdilik yalnız metinde. Simülatörde hala eski program var.'],
    },
    {
      say: ['Press **Assemble**. It turns the text into machine code and loads it into the simulator.',
        '**Assemble**\'a basın. Assemble metni makine koduna çevirir ve simülatöre yükler.'],
      needs: [4], at: 'assemble', ok: s => s.edited && s.first === 0x90, look: 'line6',
      then: ['The new program is loaded, and the bar is on its first instruction. MOV AL,90H became two bytes: B0 90.',
        'Yeni program yüklendi, çubuk ilk komutunda. MOV AL,90H iki byte oldu: B0 90.'],
    },
    {
      say: ['Press **Step** again, and look at AL.',
        'Yeniden **Step**\'e basın ve AL\'ye bakın.'],
      needs: [4, 5], at: 'step', ok: s => s.ic >= 1 && s.al === 0x90, look: 'ax',
      stray: [s => s.ic > 1, ['AL has changed since. Press **Reset**, then press **Step** once.',
        'AL sonradan değişti. **Reset**\'e, sonra bir kez **Step**\'e basın.']],
      then: ['AL is 90: your change works. You will do the same with every program: write, Assemble, Step, look.',
        'AL 90 oldu: değişikliğiniz çalışıyor. Her programda aynısını yapacaksınız: yaz, Assemble, Step, bak.'],
    },
  ],
}];

// Where the lesson is now, from where it was and the page's state: at, the step, and
// done, whether it is done and waits for Next. A step that was done stays done,
// so its sentence can be read while the student tries other buttons.
function lessonNow(lesson, at, done, s) {
  let steps = lesson.steps;
  if (at > 0 && !s.onFile) return { at, done, away: true };
  let back = (steps[at].needs || []).find(i => !steps[i].ok(s));
  if (back !== undefined) return { at: back, done: false, away: false };
  return { at, done: done || steps[at].ok(s), away: false };
}
