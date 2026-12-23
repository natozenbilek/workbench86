// Lessons: what each step says, points at and waits for
//
// A lesson runs on the page itself (app/lessons/ui.js): a balloon says one thing,
// a ring marks where, and the student does it with the real button.
//
// Two rules, checked by tests/lessons.test.js:
//   one step gives one new thing: teaches names it, null for a step that gives none;
//   a step uses only what it or a step before it teaches.
//
// A step:
//   say    what to do or to know; **word** is a name on the screen
//   at     what the ring marks (a place of LESSON_PLACES, ui.js), null for nothing
//   ic     how many lines have run when the step starts and when it is done; the same
//          twice for a step that is only read, null where it does not matter
//   text   the number on line 2 of the program, prog the one in the processor:
//          before the student's change, and after it
//   pair   the balloon shows line 2 of the text beside line 2 of the processor's copy
//   then   what to look at now that it is done, and look, the place the ring marks
//   sees   a label of the page the step names only to say where a thing is
// Text is [English, Turkish]. The words on the page are English in both.
const LESSONS = [{
  id: 'first',
  title: ['Your first program', 'İlk programınız'],
  key: 'First lesson',
  file: 'first-lesson.asm',
  program: '        MOV     AL,5\n        ADD     AL,3\n',
  steps: [
    {
      teaches: 'order', kind: 'open', at: 'program', text: 3, prog: 3, ic: [0, 0], look: 'program',
      say: ['This program adds 5 and 3. Press Open it here.',
        'Bu program 5 ile 3\'ü toplar. Buradaki Aç düğmesine basın.'],
      then: ['The program has two lines. Each line is one small job, done from top to bottom.',
        'Programın iki satırı var. Her satır küçük bir iş; işler yukarıdan aşağıya yapılır.'],
    },
    {
      teaches: 'processor', at: 'cpu', text: 3, prog: 3, ic: [0, 0],
      say: ['The processor does the jobs. It keeps its numbers in these boxes.',
        'İşleri işlemci yapar. Sayıları bu kutularda tutar.'],
    },
    {
      teaches: 'AL', sees: 'AX', at: 'al', text: 3, prog: 3, ic: [0, 0],
      say: ['This program uses one box: **AL**, the marked half of AX. There is 0 in it now.',
        'Bu program tek kutu kullanır: AX\'in işaretli yarısı olan **AL**. Şimdi içinde 0 var.'],
    },
    {
      teaches: 'MOV', at: 'line1', text: 3, prog: 3, ic: [0, 0],
      say: ['The first job is **MOV AL,5**: put 5 in AL. It is not done yet.',
        'İlk iş **MOV AL,5**: AL\'ye 5 koy. Henüz yapılmadı.'],
    },
    {
      teaches: 'Step', at: 'step', text: 3, prog: 3, ic: [0, 1], look: 'al',
      say: ['Press **Step**. The processor does one job.',
        '**Step**\'e basın. İşlemci tek bir işi yapar.'],
      then: ['The first job is done: 5 is in AL now.',
        'İlk iş yapıldı: AL\'de artık 5 var.'],
    },
    {
      teaches: 'digits', at: 'al', text: 3, prog: 3, ic: [1, 1],
      say: ['It says 05, and that is 5. AL is always shown with two digits.',
        'Burada 05 yazıyor, yani 5. AL hep iki haneyle gösterilir.'],
    },
    {
      teaches: 'bar', at: 'line2', text: 3, prog: 3, ic: [1, 1],
      say: ['The blue bar went down to the second line. It always shows the next job.',
        'Mavi çubuk ikinci satıra indi. Hep sıradaki işi gösterir.'],
    },
    {
      teaches: 'ADD', at: 'line2', text: 3, prog: 3, ic: [1, 1],
      say: ['The second job is **ADD AL,3**: add 3 to the number in AL.',
        'İkinci iş **ADD AL,3**: AL\'deki sayıya 3 ekle.'],
    },
    {
      teaches: 'end', at: 'step', text: 3, prog: 3, ic: [1, 2], look: 'al',
      say: ['Press **Step** again.',
        'Yeniden **Step**\'e basın.'],
      then: ['5 + 3 is 8, and AL says 08. The program is over, so the blue bar is gone.',
        '5 + 3 = 8, AL\'de de 08 yazıyor. Program bitti, bu yüzden mavi çubuk kalktı.'],
    },
    {
      teaches: 'Back', at: 'back', text: 3, prog: 3, ic: [2, 1], look: 'al',
      say: ['Press **← Back**. It undoes the last Step.',
        '**← Back**\'e basın. Son Step\'i geri alır.'],
      then: ['The 3 is taken out again: AL is back to 05.',
        'Eklenen 3 geri alındı: AL yeniden 05.'],
    },
    {
      teaches: 'copy', pair: true, at: 'program', text: 3, prog: 3, ic: [1, 1],
      say: ['The processor does not look at this text. It runs its own copy, made when you opened the program.',
        'İşlemci buradaki metne bakmaz, kendindeki kopyayı çalıştırır. Kopya, programı açtığınızda oluştu.'],
    },
    {
      teaches: 'change', kind: 'edit', pair: true, at: 'line2', text: 4, prog: 3, ic: null, look: 'line2',
      say: ['Let the program add 4: on line 2, write 4 in place of 3.',
        'Program 4 eklesin: 2. satırda 3 yerine 4 yazın.'],
      stray: ['Line 2 must be ADD AL,4.',
        '2. satır ADD AL,4 olmalı.'],
      then: ['Only your text changed. The copy in the processor still has 3.',
        'Yalnız metniniz değişti. İşlemcideki kopyada 3 duruyor.'],
    },
    {
      teaches: 'Assemble', kind: 'load', pair: true, at: 'assemble', text: 4, prog: 4, ic: [0, 0], look: 'line1',
      say: ['Press **Assemble**. It updates the copy in the processor from your text.',
        '**Assemble**\'a basın. İşlemcideki kopyayı metninize göre yeniler.'],
      then: ['Both have 4 now. Assemble also takes the program back to its start: AL is 00.',
        'Artık ikisinde de 4 var. Assemble programı başa da alır: AL yeniden 00.'],
    },
    {
      teaches: null, at: 'step', text: 4, prog: 4, ic: [0, 2], look: 'al',
      say: ['Press **Step** two times to see the new answer.',
        'Yeni sonucu görmek için iki kez **Step**\'e basın.'],
      then: ['5 + 4 is 9, and AL says 09. Your change works.',
        '5 + 4 = 9, AL\'de de 09 yazıyor. Değişikliğiniz çalıştı.'],
    },
    {
      teaches: null, kind: 'last', at: 'file', text: 4, prog: 4, ic: null,
      say: ['You always work like this: write, press Assemble, then Step and see what changes. Your program is in My files.',
        'Hep böyle çalışılır: yazın, Assemble\'a basın, Step ile ne değiştiğine bakın. Programınız My files\'ta.'],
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
  if (step.kind === 'last') return { at, done: true, away: false, fix: null };   // the goodbye: true whatever the student does now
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
