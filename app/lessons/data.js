// Lessons: what each step says, points at and waits for
//
// A lesson runs on the page itself (app/lessons/ui.js): a balloon says one thing,
// a ring marks where, and the student does it with the real button.
//
// Two rules, checked by tests/lessons.test.js:
//   one step gives one new thing: teaches names it, null for a step that gives none;
//   a step uses only what it, a step before it or an earlier lesson teaches.
//
// A lesson has its program, and how to know it: form, the text as a student may write
// it, and bytes, the lines in the processor (lessonNumber and lessonLoaded, below).
//
// A step:
//   kind   what is done in it, when not Step or Back: open, edit, load (Assemble), run,
//          pause, speed, reset; last is the goodbye
//   say    what to do or to know; **word** is a name on the screen
//   at     what the ring marks (a place of LESSON_PLACES, ui.js), null for nothing
//   ic     how many jobs have run when the step starts and when it is done; the same
//          twice for a step that is only read, null where it does not matter
//   text   what lessonNumber gives for the text, prog what lessonLoaded gives for the
//          processor: in the first lesson the number on line 2, before and after the change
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
  form: /^MOV AL ?, ?0*5H?\nADD AL ?, ?0*(\d)H?$/,
  bytes: /^176,5\n4,(\d+)$/,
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
}, {
  id: 'run',
  title: ['A program that never ends', 'Hiç bitmeyen program'],
  key: 'Second lesson',
  file: 'second-lesson.asm',
  program: 'AGAIN:  MOV     AL,1\n        MOV     AL,2\n        JMP     AGAIN\n',
  form: /^AGAIN: ?MOV AL ?, ?0*1H?\nMOV AL ?, ?0*2H?\nJMP AGAIN$/,
  bytes: /^176,1\n176,2\n235,250$/,
  steps: [
    {
      teaches: 'repeat', kind: 'open', at: 'program', text: 0, prog: 0, ic: [0, 0], look: 'program',
      say: ['This program puts 1 and 2 in AL by turns, as a light blinks on and off. Press Open it here.',
        'Bu program AL\'ye sırayla 1 ve 2 koyar, yanıp sönen bir ışık gibi. Buradaki Aç düğmesine basın.'],
      then: ['You know **MOV**: the first line puts 1 in AL, the second line puts 2.',
        '**MOV**\'u biliyorsunuz: ilk satır AL\'ye 1 koyar, ikinci satır 2 koyar.'],
    },
    {
      teaches: 'AGAIN', at: 'line1', text: 0, prog: 0, ic: [0, 0],
      say: ['**AGAIN** is the name of the first line. A name does nothing: the job of this line is MOV AL,1.',
        '**AGAIN**, ilk satırın adı. Ad iş yaptırmaz: bu satırın işi MOV AL,1.'],
    },
    {
      teaches: 'JMP', at: 'line3', text: 0, prog: 0, ic: [0, 0],
      say: ['The third job is **JMP AGAIN**: go to the line named AGAIN.',
        'Üçüncü iş **JMP AGAIN**: AGAIN adlı satıra git.'],
    },
    {
      teaches: null, at: 'step', text: 0, prog: 0, ic: [0, 2], look: 'al',
      say: ['Press **Step** two times and watch AL.',
        'İki kez **Step**\'e basın, AL\'yi izleyin.'],
      then: ['AL was 01 first, and now it is 02. The two jobs are done.',
        'AL önce 01 oldu, şimdi 02. İki iş de yapıldı.'],
    },
    {
      teaches: 'loop', at: 'step', text: 0, prog: 0, ic: [2, 3], look: 'line1',
      say: ['The next job is JMP AGAIN. Press **Step**.',
        'Sıradaki iş JMP AGAIN. **Step**\'e basın.'],
      then: ['The blue bar went back up to the first line. AL did not change.',
        'Mavi çubuk yeniden ilk satıra çıktı. AL değişmedi.'],
    },
    {
      teaches: 'endless', at: 'program', text: 0, prog: 0, ic: [3, 3],
      say: ['So the same three jobs are done again and again. This program never ends.',
        'Yani aynı üç iş hep yeniden yapılır. Bu program hiç bitmez.'],
    },
    {
      teaches: 'Run', kind: 'run', at: 'run', text: 0, prog: 0, ic: null, look: 'al',
      say: ['Press **Run**. The processor does the jobs one after another, without Step.',
        '**Run**\'a basın. İşlemci işleri Step beklemeden art arda yapar.'],
      then: ['AL goes 01, 02, 01, 02 by itself. The program is running.',
        'AL kendiliğinden 01, 02, 01, 02 oluyor. Program çalışıyor.'],
    },
    {
      teaches: 'Pause', kind: 'pause', at: 'run', text: 0, prog: 0, ic: null, look: 'program',
      say: ['While the program runs, the same button is **Pause**. Press it.',
        'Program çalışırken aynı düğmenin adı **Pause** olur. Ona basın.'],
      then: ['The program stopped where it was. The blue bar shows the next job.',
        'Program olduğu yerde durdu. Mavi çubuk sıradaki işi gösteriyor.'],
    },
    {
      teaches: 'speed', kind: 'speed', at: 'speed', text: 0, prog: 0, ic: null, look: 'speed',
      say: ['The speed of Run is chosen in this list. Choose **5 Hz**: 5 jobs a second.',
        'Run\'ın hızı bu listeden seçilir. **5 Hz** seçin: saniyede 5 iş.'],
      then: ['Run is slower now, so you can follow each job.',
        'Run artık daha yavaş, her işi gözle izleyebilirsiniz.'],
    },
    {
      teaches: null, kind: 'run', at: 'run', text: 0, prog: 0, ic: null, look: 'program',
      say: ['Press **Run**. The program goes on from where it stopped: watch the blue bar.',
        '**Run**\'a basın. Program durduğu yerden sürer: mavi çubuğu izleyin.'],
      then: ['The bar goes down line by line. After the third line it is back at the first.',
        'Çubuk satır satır iniyor. Üçüncü satırdan sonra yeniden ilk satıra çıkıyor.'],
    },
    {
      teaches: 'Reset', kind: 'reset', at: 'reset', text: 0, prog: 0, ic: null, look: 'line1',
      say: ['Press **Reset**. It stops the program and takes it back to its start.',
        '**Reset**\'e basın. Programı durdurur ve başa alır.'],
      then: ['The program is back at its first line, and AL is 00. Pause left both as they were.',
        'Program yeniden ilk satırda, AL de 00 oldu. Pause ikisini de olduğu gibi bırakmıştı.'],
    },
    {
      teaches: null, kind: 'last', at: 'speed', text: 0, prog: 0, ic: null,
      say: ['Step does one job. Run does the jobs until you stop it. The speed stays at 5 Hz until you choose another.',
        'Step tek bir iş yaptırır. Run, siz durdurana kadar işleri art arda yaptırır. Hız, siz değiştirene kadar 5 Hz kalır.'],
    },
  ],
}];

// Which program the text is: the number on line 2 for the lesson that changes it, 0
// for a lesson whose program stays as it is, NaN when it is another program.
function lessonNumber(text, lesson) {
  let m = lesson.form.exec(text.toUpperCase().split('\n')
    .map(l => l.replace(/;.*/, '').trim().replace(/\s+/g, ' ')).filter(Boolean).join('\n'));
  return m ? +(m[1] || 0) : NaN;
}
// The same of the bytes in the processor, the assembler's lines.
function lessonLoaded(lines, lesson) {
  let m = lesson.bytes.exec(lines.map(l => l.bytes.join()).join('\n'));
  return m ? +(m[1] || 0) : NaN;
}

const LESSON_SPEED = 5;   // the Hz the second lesson asks for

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
  if (s.text !== step.text) return edit >= 0 && at > edit ? { at: edit, done: false, away: false, fix: null } : { at, done: false, away: true, fix: null };
  if (step.kind === 'speed') return { at, done: s.spd === LESSON_SPEED, away: false, fix: null };
  if (s.running && s.prog === step.prog && step.ic === null) return { at, done: step.kind === 'run', away: false, fix: null };
  if (s.running) return { at, done: false, away: false, fix: 'pause' };
  if (s.prog !== step.prog) return { at, done: false, away: false, fix: step.kind === 'load' ? null : 'assemble' };
  if (step.ic === null) return { at, done: step.kind === 'pause' || (step.kind === 'reset' && s.ic === 0), away: false, fix: null };
  let [from, to] = step.ic;
  let fix = s.ic < Math.min(from, to) ? 'step' : s.ic > Math.max(from, to) ? 'back' : null;
  return { at, done: s.ic === to, away: false, fix };
}
