// Lessons: what each step says, points at and waits for
//
// A lesson runs on the page itself (app/lessons/ui.js): a strip under the header
// says one thing, a ring marks where, and the student does it with the real button.
//
// Two rules, checked by tests/lessons.test.js:
//   one step gives one new thing: teaches names it, null for a step that gives none;
//   a step uses only what it or a step before it teaches.
//
// A step:
//   say    what to do or to know; **word** is a name on the screen
//   sees   a label of the page the step names only to say where a thing is
//   at     what the ring marks (a place of LESSON_PLACES, ui.js), null for nothing
//   ic     how many lines have run when the step starts and when it is done; the same
//          twice for a step that is only read, null where it does not matter
//   text   the number on line 2 of the program, prog the one in the processor:
//          before the student's change, and after it
//   then   what to look at now that it is done, and look, the place the ring marks
// Text is [English, Turkish]. The words on the page are English in both.
const LESSONS = [{
  id: 'first',
  title: ['Your first program', 'İlk programınız'],
  key: 'First lesson',
  file: 'first-lesson.asm',
  program: '        MOV     AL,5\n        ADD     AL,3\n',
  steps: [
    {
      teaches: 'order', kind: 'open', at: 'line1', text: 3, prog: 3, ic: [0, 0], look: 'line1',
      say: ['The program of this lesson has two lines. Press Open it, on this strip.',
        'Bu dersin programı iki satır. Bu şeritteki Aç düğmesine basın.'],
      then: ['The two lines run one at a time, from top to bottom.',
        'İki satır yukarıdan aşağıya, teker teker çalışır.'],
    },
    {
      teaches: 'AL', sees: 'AX', at: 'al', text: 3, prog: 3, ic: [0, 0],
      say: ['**AL** is a small box in the processor that holds one number. It is in the ring, under AX.',
        '**AL**, işlemcinin içinde tek sayı tutan küçük bir kutu. Halkanın içinde, AX\'in altında.'],
    },
    {
      teaches: 'digits', at: 'al', text: 3, prog: 3, ic: [0, 0],
      say: ['AL is 00 now, which is 0. The page always writes AL with two digits.',
        'AL şimdi 00, yani 0. Sayfa AL\'yi hep iki haneyle yazar.'],
    },
    {
      teaches: 'bar', at: 'line1', text: 3, prog: 3, ic: [0, 0],
      say: ['The blue bar at the start of line 1 shows the line that runs next.',
        '1. satırın başındaki mavi çubuk, sıradaki satırı gösterir.'],
    },
    {
      teaches: 'MOV', at: 'line1', text: 3, prog: 3, ic: [0, 0],
      say: ['**MOV AL,5** puts 5 in AL. It has not run yet.',
        '**MOV AL,5** satırı AL\'ye 5 koyar. Henüz çalışmadı.'],
    },
    {
      teaches: 'Step', at: 'step', text: 3, prog: 3, ic: [0, 1], look: 'al',
      say: ['Press **Step**. It runs one line.',
        '**Step**\'e basın. Step tek satır çalıştırır.'],
      then: ['The line ran: AL is 05.', 'Satır çalıştı: AL 05 oldu.'],
    },
    {
      teaches: 'ADD', at: 'line2', text: 3, prog: 3, ic: [1, 1],
      say: ['The blue bar is on line 2 now. **ADD AL,3** adds 3 to the number in AL.',
        'Mavi çubuk 2. satıra indi. **ADD AL,3** satırı AL\'deki sayıya 3 ekler.'],
    },
    {
      teaches: 'end', at: 'step', text: 3, prog: 3, ic: [1, 2], look: 'al',
      say: ['Press **Step** again.', 'Yeniden **Step**\'e basın.'],
      then: ['5 + 3: AL is 08. That was the last line, so the blue bar is gone.',
        '5 + 3: AL 08 oldu. Son satır da çalıştı, bu yüzden mavi çubuk kalktı.'],
    },
    {
      teaches: 'Back', at: 'back', text: 3, prog: 3, ic: [2, 1], look: 'al',
      say: ['Press **← Back**. It undoes the last Step.',
        '**← Back**\'e basın. Back son Step\'i geri alır.'],
      then: ['AL is 05 again.', 'AL yeniden 05 oldu.'],
    },
    {
      teaches: 'loaded', at: null, text: 3, prog: 3, ic: [1, 1],
      say: ['When you opened the program, the page loaded it into the processor too.',
        'Programı açtığınızda sayfa onu işlemciye de yükledi.'],
    },
    {
      teaches: 'change', kind: 'edit', at: 'line2', text: 4, prog: 3, ic: null, look: 'line2',
      say: ['Now change the program: on line 2, write 4 in place of 3.',
        'Şimdi programı değiştirin: 2. satırda 3 yerine 4 yazın.'],
      stray: ['Line 2 must be ADD AL,4.', '2. satır ADD AL,4 olmalı.'],
      then: ['The text has 4 now. The program in the processor still has 3.',
        'Metinde artık 4 var. İşlemcideki programda hala 3 var.'],
    },
    {
      teaches: 'Assemble', kind: 'load', at: 'assemble', text: 4, prog: 4, ic: [0, 0], look: 'al',
      say: ['Press **Assemble**. It loads the program in your text into the processor.',
        '**Assemble**\'a basın. Assemble metninizdeki programı işlemciye yükler.'],
      then: ['The program is back at its start: the blue bar is on line 1 and AL is 00.',
        'Program başa döndü: mavi çubuk 1. satırda, AL 00.'],
    },
    {
      teaches: null, at: 'step', text: 4, prog: 4, ic: [0, 2], look: 'al',
      say: ['Press **Step** two times.', 'İki kez **Step**\'e basın.'],
      then: ['5 + 4: AL is 09. Your change works.', '5 + 4: AL 09 oldu. Değişikliğiniz çalıştı.'],
    },
  ],
}];

// The number on line 2 of the lesson's program, NaN when the text is another program.
function lessonNumber(text) {
  let m = /^MOV AL ?, ?0*5H?\nADD AL ?, ?0*(\d)H?$/.exec(text.toUpperCase().split('\n')
    .map(l => l.replace(/;.*/, '').trim().replace(/\s+/g, ' ')).filter(Boolean).join('\n'));
  return m ? +m[1] : NaN;
}

// Where the lesson is now, from where it was and the page's state s: at, the step;
// done, whether Next can be pressed; away, the lesson's program is not in front;
// fix, what to press first when the simulator is not where the step starts. A step
// that was done stays done, so its sentence can be read while the student tries
// other buttons; one that is only read is not, as its sentence is about the state.
function lessonNow(lesson, at, done, s) {
  let steps = lesson.steps, step = steps[at], read = !step.then;
  let ready = s.onFile && s.text === step.text && s.prog === step.prog && !s.running;
  if (step.kind === 'open') return { at, done: done || (ready && s.ic === 0), away: false, fix: null };
  if (!s.onFile) return { at, done: done && !read, away: true, fix: null };
  if (done && !read) return { at, done, away: false, fix: null };
  let edit = steps.findIndex(x => x.kind === 'edit');
  if (step.kind === 'edit') return { at, done: s.text === step.text, away: false, fix: null };
  if (s.text !== step.text) return at > edit ? { at: edit, done: false, away: false, fix: null } : { at, done: false, away: true, fix: null };
  if (s.running) return { at, done: false, away: false, fix: 'pause' };
  if (s.prog !== step.prog) return { at, done: false, away: false, fix: step.kind === 'load' ? null : 'assemble' };
  let [from, to] = step.ic;
  let fix = s.ic < Math.min(from, to) ? 'step' : s.ic > Math.max(from, to) ? 'back' : null;
  return { at, done: s.ic === to, away: false, fix };
}
