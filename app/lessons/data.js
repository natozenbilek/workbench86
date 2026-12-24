// Lessons: what each step says, points at and waits for
//
// The lessons are the How to use page (howto/) done instead of read: its slides give
// their order, titles and drawings. A lesson runs on the page itself
// (app/lessons/ui.js): a balloon says one thing, a ring marks where, and the student
// does it with the real button.
//
// Two rules, checked by tests/lessons.test.js:
//   one step gives one new thing: teaches names it, null for a step that gives none;
//   a step uses only what it, a step before it or an earlier lesson teaches.
//
// A lesson has its program, and how to know it: form, the text as a student may write
// it, and bytes, the lines in the processor (lessonNumber and lessonLoaded, below).
// A lesson about files has files instead, the folder its example is in, and a lesson
// of drawings has drawn: nothing runs in them.
//
// A step:
//   kind   what is done in it, when not Step or Back: open, edit, load (Assemble),
//          error (an Assemble that finds the mistake), problems (its list opened), run,
//          pause, speed (hz, the one to choose), reset, fwd,
//          menu (an item of the list beside Step; did, what the box then says was done); in a lesson about files: folder, example,
//          copy (an edit of the example) and download; in a drawn lesson: send, the
//          balloon's button that sets the drawing moving (btn, its name when not Send); start is a picture before the
//          program is open, last the goodbye
//   say    what to do or to know; **word** is a name on the screen
//   at     what the ring marks (a place of LESSON_PLACES, ui.js), null for nothing
//   ic     how many instructions have run when the step starts and when it is done; the same
//          twice for a step that is only read, null where it does not matter
//   text   what lessonNumber gives for the text, prog what lessonLoaded gives for the
//          processor: in the first lesson the number on line 2, before and after the change
//   pic    a drawing (howto/img/) shown in the balloon
//   arrow  an arrow is drawn from one line of the program to another
//   pair   the balloon shows line 2 of the text beside line 2 of the processor's copy
//   err    the line with the mistake must be marked
//   then   what to look at now that it is done, and look, the place the ring marks
//   also   a second place the sentence speaks of, not dimmed
//   front  in a lesson about files: what must be in front, the example or the student's copy of it
//   sees   a label of the page the step names only to say where a thing is
// Text is [English, Turkish]. The words on the page are English in both.
const LESSONS = [{
  id: 'first',
  title: ['Step and Back', 'Step ve Back'],
  key: 'First lesson',
  file: 'first-lesson.asm',
  program: '        MOV     AL,5\n        ADD     AL,3\n',
  form: /^MOV AL ?, ?0*5H?\nADD AL ?, ?0*(\d)H?$/,
  bytes: /^176,5\n4,(\d+)$/,
  steps: [
    {
      teaches: 'simulator', kind: 'start', pic: 'd-sim-first', at: null, text: 3, prog: 3, ic: null,
      say: ['You run your code in the simulator first. The board is not needed for that.',
        'Kodunuzu önce simülatörde çalıştırırsınız. Bunun için kart gerekmez.'],
    },
    {
      teaches: 'editor', kind: 'open', at: 'program', text: 3, prog: 3, ic: [0, 0], look: 'editor',
      say: ['The program you will open adds 5 and 3. Press Open it here.',
        'Açacağınız program 5 ile 3\'ü toplar. Buradaki Aç düğmesine basın.'],
      then: ['The program opened in the editor. Programs are written here.',
        'Program editörde açıldı. Programlar burada yazılır.'],
    },
    {
      teaches: 'instruction', at: 'program', text: 3, prog: 3, ic: [0, 0],
      say: ['The program has two lines. Each line is an **instruction**, one small job, done from top to bottom.',
        'Programın iki satırı var. Her satır bir **instruction**, yani tek bir iş. Yukarıdan aşağıya yapılırlar.'],
    },
    {
      teaches: 'AL', sees: 'AX', at: 'al', text: 3, prog: 3, ic: [0, 0],
      say: ['This is **AL**, the right half of the AX box. It holds a number, now 0.',
        'Burası **AL**, AX kutusunun sağ yarısı. İçinde bir sayı durur, şimdi 0.'],
    },
    {
      teaches: 'MOV', at: 'line1', text: 3, prog: 3, ic: [0, 0],
      say: ['The first instruction is **MOV AL,5**: put 5 in AL. It is not done yet.',
        'İlk instruction **MOV AL,5**: AL\'ye 5 koy. Henüz yapılmadı.'],
    },
    {
      teaches: 'Step', at: 'step', text: 3, prog: 3, ic: [0, 1], look: 'al',
      say: ['Press **Step**. It runs one instruction.',
        '**Step**\'e basın. Tek bir instruction çalıştırır.'],
      then: ['The first instruction is done: 5 is in AL now.',
        'İlk instruction yapıldı: AL\'de artık 5 var.'],
    },
    {
      teaches: 'digits', at: 'al', text: 3, prog: 3, ic: [1, 1],
      say: ['It says 05, and that is 5. AL is always shown with two digits.',
        'Burada 05 yazıyor, yani 5. AL hep iki haneyle gösterilir.'],
    },
    {
      teaches: 'bar', at: 'line2', text: 3, prog: 3, ic: [1, 1],
      say: ['The blue bar went down to the second line. It always shows the next instruction.',
        'Mavi çubuk ikinci satıra indi. Hep sıradaki instruction\'ı gösterir.'],
    },
    {
      teaches: 'ADD', at: 'line2', text: 3, prog: 3, ic: [1, 1],
      say: ['The second instruction is **ADD AL,3**: add 3 to the number in AL.',
        'İkinci instruction **ADD AL,3**: AL\'deki sayıya 3 ekle.'],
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
      teaches: 'processor', at: 'cpu', text: 3, prog: 3, ic: [1, 1],
      say: ['It is the processor that runs the instructions. It keeps its numbers in these boxes, and AL is in the first.',
        'Instruction\'ları çalıştıran, işlemcidir. Sayıları bu kutularda tutar, AL de ilk kutunun içinde.'],
    },
    {
      teaches: 'Debug', at: 'debug', text: 3, prog: 3, ic: [1, 1],
      say: ['All of this is the Debug panel. It shows what goes on inside the simulator.',
        'Bu bölümün tamamı Debug paneli. Simülatörün içinde olanları gösterir.'],
    },
    {
      teaches: null, kind: 'last', at: 'al', text: 3, prog: 3, ic: null,
      say: ['This is how a program runs: the instructions are done one by one. In this one you saw the result of each in AL.',
        'Bir program böyle çalışır: instruction\'lar tek tek yapılır. Bu programda her birinin sonucunu AL\'de gördünüz.'],
    },
  ],
}, {
  id: 'change',
  title: ['Assemble', 'Assemble'],
  key: 'Second lesson',
  file: 'second-lesson.asm',
  program: '        MOV     AL,5\n        ADD     AL,3\n',
  form: /^MOV AL ?, ?0*5H?\nADD AL ?, ?0*(\d)H?$/,
  bytes: /^176,5\n4,(\d+)$/,
  steps: [
    {
      teaches: null, kind: 'open', at: 'program', text: 3, prog: 3, ic: [0, 0], look: 'program',
      say: ['You will change the program of the first lesson. Press Open it here.',
        'İlk dersteki programı değiştireceksiniz. Buradaki Aç düğmesine basın.'],
      then: ['It is the same program: it adds 5 and 3. No line has run yet.',
        'Aynı program: 5 ile 3\'ü toplar. Henüz hiçbir satırı çalışmadı.'],
    },
    {
      teaches: 'copy', at: 'program', text: 3, prog: 3, ic: [0, 0],
      say: ['The processor does not look at this text. It runs its own copy, which the page made when you opened the program.',
        'İşlemci buradaki metne bakmaz, kendi içindeki kopyayı çalıştırır. Kopyayı, programı açtığınızda sayfa yaptı.'],
    },
    {
      teaches: 'machine code', pic: 'd-machine-code', at: null, text: 3, prog: 3, ic: [0, 0],
      say: ['That copy is machine code. Here each line became two codes: the first says what to do, the second is the number.',
        'O kopya makine kodudur. Bu programda her satır iki koda dönüştü: ilki ne yapılacağını, ikincisi sayıyı söyler.'],
    },
    {
      teaches: 'digits A to F', pic: 'l-hex', at: null, text: 3, prog: 3, ic: [0, 0],
      say: ['The first code was B0. The B in it is a digit too: in these codes A, B, C, D, E and F come after 9.',
        'İlk kod B0\'dı. İçindeki B de bir rakam: bu kodlarda 9\'dan sonra A, B, C, D, E, F gelir.'],
    },
    {
      teaches: 'change', kind: 'edit', pair: true, at: 'line2', text: 2, prog: 3, ic: null, look: 'line2',
      say: ['Change the number that is added: on the second line, write 2 in place of 3.',
        'Eklenen sayıyı değiştirin: ikinci satırdaki 3\'ü silip yerine 2 yazın.'],
      stray: ['The second line must be ADD AL,2.',
        'İkinci satır ADD AL,2 olmalı.'],
      then: ['Only your text changed. The copy in the processor still has 3.',
        'Yalnız metniniz değişti. İşlemcideki kopyada 3 duruyor.'],
    },
    {
      teaches: 'Assemble', kind: 'load', pair: true, at: 'assemble', text: 2, prog: 2, ic: [0, 0], look: 'line2',
      say: ['Press **Assemble**. It turns your text into machine code and gives it to the processor.',
        '**Assemble**\'a basın. Metninizi makine koduna çevirir ve işlemciye verir.'],
      then: ['Now both have 2.',
        'Artık ikisinde de 2 var.'],
    },
    {
      teaches: 'status bar', at: 'status', text: 2, prog: 2, ic: [0, 0],
      say: ['This is the status bar. It says what the page did last: Assembled 2 instructions.',
        'Burası durum çubuğu. En son ne yapıldığını yazar: Assembled 2 instructions.'],
    },
    {
      teaches: 'restart', at: 'step', text: 2, prog: 2, ic: [0, 2], look: 'al',
      say: ['After Assemble the program starts from its first line. Press **Step** two times.',
        'Assemble\'dan sonra program ilk satırdan başlar. İki kez **Step**\'e basın.'],
      then: ['5 + 2 is 7, and AL says 07. Your change works.',
        '5 + 2 = 7, AL\'de de 07 yazıyor. Değişikliğiniz çalıştı.'],
    },
    {
      teaches: 'Explorer', at: 'files', text: 2, prog: 2, ic: [2, 2],
      say: ['This is the Explorer, the list of files. The program you changed is in it, under My files.',
        'Burası Explorer, dosyaların listesi. Değiştirdiğiniz program da burada, My files altında.'],
    },
    {
      teaches: null, kind: 'last', at: 'assemble', text: 2, prog: 2, ic: null,
      say: ['You always work like this: write, press Assemble, then Step and see what changes.',
        'Hep böyle çalışılır: yazın, Assemble\'a basın, Step ile ne değiştiğine bakın.'],
    },
  ],
}, {
  id: 'run',
  title: ['Run and its speed', 'Run ve hızı'],
  key: 'Third lesson',
  file: 'third-lesson.asm',
  program: 'AGAIN:  MOV     AL,1\n        MOV     AL,2\n        JMP     AGAIN\n',
  form: /^AGAIN: ?MOV AL ?, ?0*1H?\nMOV AL ?, ?0*2H?\nJMP AGAIN$/,
  bytes: /^176,1\n176,2\n235,250$/,
  steps: [
    {
      teaches: 'repeat', kind: 'open', at: 'program', text: 0, prog: 0, ic: [0, 0], look: 'program',
      say: ['The program you will open puts 1 and 2 in AL by turns. Press Open it here.',
        'Açacağınız program AL\'ye sırayla 1 ve 2 koyar. Buradaki Aç düğmesine basın.'],
      then: ['You know **MOV**: the first line puts 1 in AL, the second line puts 2.',
        '**MOV**\'u biliyorsunuz: ilk satır AL\'ye 1 koyar, ikinci satır 2 koyar.'],
    },
    {
      teaches: 'JMP', arrow: [3, 1], at: 'line3', text: 0, prog: 0, ic: [0, 0],
      say: ['The last line is **JMP AGAIN**: go back to the line named AGAIN.',
        'Son satır **JMP AGAIN**: AGAIN adlı satıra geri dön.'],
    },
    {
      teaches: 'endless', arrow: [3, 1], at: 'step', text: 0, prog: 0, ic: [0, 3], look: 'line1',
      say: ['Press **Step** three times and watch the blue bar.',
        'Üç kez **Step**\'e basın, mavi çubuğu izleyin.'],
      then: ['The bar is back at the first line. This program never ends.',
        'Çubuk yeniden ilk satırda. Bu program hiç bitmez.'],
    },
    {
      teaches: 'Run', kind: 'run', at: 'run', text: 0, prog: 0, ic: null, look: 'al',
      say: ['Press **Run**. The processor runs the instructions one after another, without Step.',
        '**Run**\'a basın. İşlemci instruction\'ları Step beklemeden art arda çalıştırır.'],
      then: ['AL goes 01, 02, 01, 02 by itself. The program is running.',
        'AL kendiliğinden 01, 02, 01, 02 oluyor. Program çalışıyor.'],
    },
    {
      teaches: 'Pause', kind: 'pause', at: 'run', text: 0, prog: 0, ic: null, look: 'program',
      say: ['While the program runs, the same button is **Pause**. Press it.',
        'Program çalışırken aynı düğmenin adı **Pause** olur. Ona basın.'],
      then: ['The program stopped where it was. The blue bar shows the next instruction.',
        'Program olduğu yerde durdu. Mavi çubuk sıradaki instruction\'ı gösteriyor.'],
    },
    {
      teaches: 'speed', kind: 'speed', hz: 5, at: 'speed', text: 0, prog: 0, ic: null, look: 'speed',
      say: ['The speed of Run is chosen in this list. Choose **5 Hz**: 5 instructions a second.',
        'Run\'ın hızı bu listeden seçilir. **5 Hz** seçin: saniyede 5 instruction.'],
      then: ['Run will be slower now, and you can follow each instruction.',
        'Run\'a bastığınızda program daha yavaş çalışacak, her instruction\'ı izleyebileceksiniz.'],
    },
    {
      teaches: null, kind: 'run', arrow: [3, 1], at: 'run', text: 0, prog: 0, ic: null, look: 'program',
      say: ['Press **Run**. The program goes on from where it stopped: watch the blue bar.',
        '**Run**\'a basın. Program kaldığı yerden devam eder: mavi çubuğu izleyin.'],
      then: ['The bar goes down line by line. After the third line it is back at the first.',
        'Çubuk satır satır iniyor. Üçüncü satırdan sonra yeniden ilk satıra çıkıyor.'],
    },
    {
      teaches: 'Max', kind: 'speed', hz: 9999, at: 'speed', text: 0, prog: 0, ic: null, look: 'al',
      say: ['Choose **Max** in the same list. Run then goes as fast as it can.',
        'Aynı listeden **Max** seçin. Run olabildiğince hızlı çalışır.'],
      then: ['AL changes too fast for the eye.',
        'AL gözün izleyemeyeceği kadar hızlı değişiyor.'],
    },
    {
      teaches: 'waiting programs', kind: 'start', pic: 'l-wait', at: null,
      say: ['Some programs wait on purpose, and at the slower speeds that can take minutes. If the status bar says **use Max speed**, choose Max.',
        'Bazı programlar bilerek bekler, yavaş hızlarda bu dakikalar sürebilir. Durum çubuğu **use Max speed** derse Max\'ı seçin.'],
    },
    {
      teaches: 'Reset', kind: 'reset', at: 'reset', text: 0, prog: 0, ic: null, look: 'line1',
      say: ['Press **Reset**. It stops the program and takes it back to its start.',
        '**Reset**\'e basın. Programı durdurur ve başa alır.'],
      then: ['The program is back at its first line, and AL is 00. Pause does not change them.',
        'Program yeniden ilk satırda, AL de 00 oldu. Pause ise satırı ve AL\'yi değiştirmez.'],
    },
    {
      teaches: null, kind: 'last', at: 'speed', text: 0, prog: 0, ic: null,
      say: ['Run goes on until the program ends or you stop it. Its speed stays at Max, and a reload of the page makes it 20 Hz again.',
        'Run, program bitene ya da siz durdurana kadar sürer. Hızı Max kalır, sayfayı yenilerseniz 20 Hz\'e döner.'],
    },
  ],
}, {
  id: 'errors',
  title: ['Errors', 'Hatalar'],
  key: 'Fourth lesson',
  file: 'fourth-lesson.asm',
  program: 'AGAIN:  MOV     AL,1\n        MOV     AL,2\n        JMP     AGAIN\n',
  form: /^AGAIN: ?MOV AL ?, ?0*1H?\nMOV AL ?, ?0*2H?\nJMP AGAIN(1)?$/,
  bytes: /^176,1\n176,2\n235,250$/,
  steps: [
    {
      teaches: null, kind: 'open', at: 'program', text: 0, prog: 0, ic: [0, 0], look: 'program',
      say: ['You will make a mistake in this lesson on purpose, to see what the page shows. Press Open it here.',
        'Bu derste bilerek bir hata yapacak, sayfanın ne gösterdiğini göreceksiniz. Buradaki Aç düğmesine basın.'],
      then: ['It is the program of the last lesson. No line has run yet.',
        'Önceki dersin programı. Henüz hiçbir satırı çalışmadı.'],
    },
    {
      teaches: 'label', at: 'line1', text: 0, prog: 0, ic: [0, 0],
      say: ['AGAIN at the start of line 1 is a **label**: the name of that line.',
        '1. satırın başındaki AGAIN bir **label**, yani o satırın adı.'],
    },
    {
      teaches: 'wrong name', kind: 'edit', at: 'line3', text: 1, prog: 0, ic: null, look: 'line3',
      say: ['Now the mistake: on line 3, write AGAIN1 in place of AGAIN.',
        'Şimdi hatayı yapın: 3. satırda AGAIN yerine AGAIN1 yazın.'],
      then: ['Line 3 now wants to go to a label named AGAIN1. The program has no such label.',
        '3. satır artık AGAIN1 adlı bir label\'a gitmek istiyor. Programda öyle bir label yok.'],
      stray: ['Line 3 must be JMP AGAIN1.',
        '3. satır JMP AGAIN1 olmalı.'],
    },
    {
      teaches: 'check while typing', err: true, at: 'line3', text: 1, prog: 0, ic: null,
      say: ['The page checks your text as you type. It put a red wavy line under the mistake.',
        'Sayfa, metninizi siz yazarken denetler. Hatalı satırın altına kırmızı, dalgalı bir çizgi çekti.'],
    },
    {
      teaches: 'F8', err: true, at: 'line3', text: 1, prog: 0, ic: null,
      say: ['In a long program, the **F8** key takes you to the next line with an error. On a Mac it is often **Fn+F8**.',
        'Uzun bir programda **F8** tuşu sizi sıradaki hatalı satıra götürür. Mac\'te çoğunlukla **Fn+F8**.'],
    },
    {
      teaches: 'Problems', kind: 'problems', err: true, at: 'errors', text: 1, prog: 0, ic: null, look: 'problems',
      say: ['This button counts the errors. Press it: the list, **Problems**, opens.',
        'Bu düğme hataları sayar. Basın: **Problems** adlı liste açılır.'],
      then: ['Each row of the list is one error. Click it and you are on its line in the program.',
        'Listedeki her satır bir hatadır. Birine tıklarsanız programdaki yerine gidersiniz.'],
    },
    {
      teaches: 'banner', kind: 'error', at: 'assemble', text: 1, prog: 0, ic: null, look: 'banner',
      say: ['Press **Assemble** with the mistake still there.',
        'Hatayı düzeltmeden **Assemble**\'a basın.'],
      then: ['The red banner says where the mistake is and what: line 3, an unknown label.',
        'Kırmızı şerit hatanın yerini ve ne olduğunu söyler: 3. satır, bilinmeyen label.'],
    },
    {
      teaches: null, kind: 'edit', at: 'line3', text: 0, prog: 0, ic: null, look: 'line3',
      say: ['Put it right: on line 3, write AGAIN again.',
        'Hatayı düzeltin: 3. satırda yeniden AGAIN yazın.'],
      then: ['The banner and the wavy line are gone: the page finds no error now.',
        'Kırmızı şerit de dalgalı çizgi de gitti: sayfa artık hata bulmuyor.'],
    },
    {
      teaches: 'Ctrl+Enter', kind: 'load', at: 'assemble', text: 0, prog: 0, ic: null, look: 'program',
      say: ['Press **Assemble**. The keys **Ctrl+Enter** do the same, on a Mac **Cmd+Enter**.',
        '**Assemble**\'a basın. **Ctrl+Enter** tuşları da aynı işi yapar, Mac\'te **Cmd+Enter**.'],
      then: ['No red banner this time: Assemble found no error.',
        'Bu kez kırmızı şerit çıkmadı: Assemble hata bulmadı.'],
    },
    {
      teaches: 'Ctrl+click', at: 'line3', text: 0, prog: 0, ic: [0, 0],
      say: ['**Ctrl+click** on AGAIN here takes you to its label, on line 1. On a Mac it is **Cmd+click**.',
        'Buradaki AGAIN\'e **Ctrl+click** yaparsanız label\'ın olduğu 1. satıra gidersiniz. Mac\'te **Cmd+click**.'],
    },
    {
      teaches: null, kind: 'last', at: 'assemble', text: 0, prog: 0, ic: null,
      say: ['With an error it is always the same: read the banner, put that line right, press Assemble again.',
        'Hata çıkınca yol hep aynıdır: şeridi okuyun, o satırı düzeltin, yeniden Assemble\'a basın.'],
    },
  ],
}, {
  id: 'current',
  title: ['Current instruction and IP', 'Current instruction ve IP'],
  key: 'Fifth lesson',
  file: 'fifth-lesson.asm',
  program: 'AGAIN:  MOV     AL,5\n        ADD     AL,3\n        JMP     AGAIN\n',
  form: /^AGAIN: ?MOV AL ?, ?0*5H?\nADD AL ?, ?0*3H?\nJMP AGAIN$/,
  bytes: /^176,5\n4,3\n235,250$/,
  steps: [
    {
      teaches: null, kind: 'open', at: 'program', text: 0, prog: 0, ic: [0, 0], look: 'program',
      say: ['The program you will open adds 5 and 3, then starts over. Press Open it here.',
        'Açacağınız program 5 ile 3\'ü toplar, sonra başa döner. Buradaki Aç düğmesine basın.'],
      then: ['You know all three instructions: **MOV**, **ADD** and **JMP**. None has run yet.',
        'Üç instruction\'ı da biliyorsunuz: **MOV**, **ADD** ve **JMP**. Henüz hiçbiri çalışmadı.'],
    },
    {
      teaches: 'Current instruction', at: 'step', also: 'current', text: 0, prog: 0, ic: [0, 1], look: 'current',
      say: ['Press **Step** and look at the **Current instruction** box.',
        '**Step**\'e basın, **Current instruction** kutusuna bakın.'],
      then: ['The box says which instruction has just run: MOV AL,05.',
        'Kutu az önce çalışan instruction\'ı yazar: MOV AL,05.'],
    },
    {
      teaches: 'done and next', at: 'line2', also: 'current', text: 0, prog: 0, ic: [1, 1],
      say: ['In spite of its name, the box shows the one that is done. The blue bar shows the next one: ADD AL,3.',
        'Adı Current olsa da kutu, biten instruction\'ı gösterir. Mavi çubuk sıradakini gösterir: ADD AL,3.'],
    },
    {
      teaches: 'AX', at: 'changes', text: 0, prog: 0, ic: [1, 1],
      say: ['The last row says what changed. **AX** went from 0000 to 0005, because AL is its right half.',
        'En alt satır neyin değiştiğini söyler. **AX** 0000\'dan 0005\'e geçti, çünkü AL onun sağ yarısı.'],
    },
    {
      teaches: 'IP', at: 'ip', also: 'changes', text: 0, prog: 0, ic: [1, 1],
      say: ['In the machine code each code has a place with a number. **IP** holds the place of the next instruction: now 0102.',
        'Makine kodunda her kodun numaralı bir yeri vardır. **IP** sıradaki instruction\'ın yerini tutar: şimdi 0102.'],
    },
    {
      teaches: 'hex', pic: 'l-hex-ten', at: null, text: 0, prog: 0, ic: [1, 1],
      say: ['You know the digits A to F. After F comes 10, which is sixteen here. Numbers written this way are called **hex**.',
        'A\'dan F\'ye rakamları biliyorsunuz. F\'den sonra 10 gelir, burada on altı demektir. Bu yazıma **hex** denir.'],
    },
    {
      teaches: 'the letter H', pic: 'l-hex-h', at: null, text: 0, prog: 0, ic: [1, 1],
      say: ['In a program a hex number ends in H: 10H is sixteen, 10 is ten. The boxes of AX and IP are always hex, without the H.',
        'Programda hex sayının sonuna H konur: 10H on altı, 10 ise ondur. AX ve IP kutuları hep hex\'tir, H yazmazlar.'],
    },
    {
      teaches: 'place', pic: 'd-instruction-places', at: null, text: 0, prog: 0, ic: [1, 1],
      say: ['The program starts at 0100. Line 1 has two codes and takes two places, so line 2 is at 0102.',
        'Program 0100\'den başlar. İlk satırın iki kodu iki yer tutar, bu yüzden ikinci satır 0102\'de.'],
    },
    {
      teaches: 'the Memory section', kind: 'memory', at: 'memory', text: 0, prog: 0, ic: [1, 1], look: 'memory',
      say: ['You can see these codes on the page too. Click **Memory**, lower in the panel.',
        'Bu kodları ekranda da görebilirsiniz. Panelin aşağısındaki **Memory**\'ye tıklayın.'],
      then: ['The first row starts at 0100: B0 05 04 03. It is the machine code of your program.',
        'İlk satır 0100\'den başlar: B0 05 04 03. Programınızın makine kodu bu.'],
    },
    {
      teaches: 'the green code', at: 'memory', text: 0, prog: 0, ic: [1, 1],
      say: ['The green one, 04, is at the place in IP: 0102. The next Step runs from there.',
        'Yeşil olan 04, IP\'nin gösterdiği yerde: 0102. Sıradaki Step oradan çalıştırır.'],
    },
    {
      teaches: 'the place goes back', at: 'step', also: 'ip', text: 0, prog: 0, ic: [1, 3], look: 'ip',
      say: ['Press **Step** two times and watch IP.',
        'İki kez **Step**\'e basın, IP\'yi izleyin.'],
      then: ['First it was 0104. Then JMP went back to line 1, and IP is 0100 again.',
        'Önce 0104 oldu. Sonra JMP ilk satıra döndü, IP yeniden 0100.'],
    },
    {
      teaches: 'JMP short', at: 'current', text: 0, prog: 0, ic: [3, 3],
      say: ['The box writes your JMP AGAIN as **JMP short**, the same JMP to a near place. Below it is the place: 0100.',
        'Kutu, JMP AGAIN\'inizi **JMP short** diye yazar, yani yakına giden aynı JMP. Gittiği yer altında: 0100.'],
    },
    {
      teaches: null, at: 'back', text: 0, prog: 0, ic: [3, 2], look: 'ip',
      say: ['Press **← Back**. It undoes the JMP.',
        '**← Back**\'e basın. JMP\'yi geri alır.'],
      then: ['IP is back too: 0104, the place of line 3.',
        'IP de geri geldi: 0104, yani 3. satırın yeri.'],
    },
    {
      teaches: 'Fwd', kind: 'fwd', at: 'fwd', text: 0, prog: 0, ic: [2, 3], look: 'ip',
      say: ['Now press **Fwd →**. It does again what Back has undone.',
        'Şimdi **Fwd →** düğmesine basın. Back\'in geri aldığını yeniden yapar.'],
      then: ['The JMP is done again, and IP is 0100.',
        'JMP yeniden yapıldı, IP de 0100 oldu.'],
    },
    {
      teaches: null, kind: 'last', at: 'current', text: 0, prog: 0, ic: null,
      say: ['After each Step look at two places: Current instruction says what was done, IP says where the next one is.',
        'Her Step\'ten sonra iki yere bakın: Current instruction ne yapıldığını, IP sıradakinin yerini söyler.'],
    },
  ],
}, {
  id: 'menu',
  title: ['The Step menu', 'Step\'in menüsü'],
  key: 'Sixth lesson',
  file: 'sixth-lesson.asm',
  program: 'AGAIN:  MOV     AL,5\n        CALL    PLUS3\n        JMP     AGAIN\nPLUS3:  ADD     AL,3\n        RET\n',
  form: /^AGAIN: ?MOV AL ?, ?0*5H?\nCALL PLUS3\nJMP AGAIN\nPLUS3: ?ADD AL ?, ?0*3H?\nRET$/,
  bytes: /^176,5\n232,2,0\n235,249\n4,3\n195$/,
  steps: [
    {
      teaches: null, kind: 'open', at: 'program', text: 0, prog: 0, ic: [0, 0], look: 'line4',
      say: ['The program you will open adds 5 and 3 too, but the adding is a part of its own. Press Open it here.',
        'Açacağınız program da 5 ile 3\'ü toplar, ama toplama ayrı bir parça. Buradaki Aç düğmesine basın.'],
      then: ['The adding is that part. It starts at the label PLUS3.',
        'O parça bu: toplama, PLUS3 adlı label\'da başlıyor.'],
    },
    {
      teaches: 'CALL', arrow: [2, 4], at: 'line2', text: 0, prog: 0, ic: [0, 0],
      say: ['**CALL PLUS3**: go to PLUS3. When that part is done, the program comes back.',
        '**CALL PLUS3**: PLUS3\'e git. O parça bitince program geri döner.'],
    },
    {
      teaches: 'RET', arrow: [5, 3], at: 'line5', text: 0, prog: 0, ic: [0, 0],
      say: ['**RET** is the end of the part. It goes back to the line after the CALL.',
        '**RET** parçanın sonudur. CALL\'dan sonraki satıra geri döner.'],
    },
    {
      teaches: 'into a CALL', at: 'step', text: 0, prog: 0, ic: [0, 2], look: 'line4',
      say: ['Press **Step** two times.',
        'İki kez **Step**\'e basın.'],
      then: ['The second Step ran the CALL. It only went to PLUS3, and the blue bar is there now.',
        'İkinci Step CALL\'u çalıştırdı. CALL yalnız PLUS3\'e götürdü, mavi çubuk şimdi orada.'],
    },
    {
      teaches: 'Step out', kind: 'menu', did: 'Step out', at: 'out', also: 'list', text: 0, prog: 0, ic: [2, 4], look: 'line3',
      say: ['Press **▾** beside Step. In its list choose **Step out**.',
        'Step\'in yanındaki **▾** düğmesine basın. Açılan listeden **Step out**\'u seçin.'],
      then: ['The rest of the part ran at once. You are back at the line after the CALL.',
        'Parçanın kalanı bir kerede çalıştı. CALL\'dan sonraki satıra döndünüz.'],
    },
    {
      teaches: 'one Back', at: 'back', text: 0, prog: 0, ic: [4, 2], look: 'line4',
      say: ['Press **← Back** once.',
        'Bir kez **← Back**\'e basın.'],
      then: ['One Back undid the whole Step out. You are in PLUS3 again.',
        'Tek Back, Step out\'un hepsini geri aldı. Yeniden PLUS3\'ün içindesiniz.'],
    },
    {
      teaches: null, at: 'step', text: 0, prog: 0, ic: [2, 3], look: 'line5',
      say: ['Press **Step** once.',
        'Bir kez **Step**\'e basın.'],
      then: ['The ADD has run and RET is next. You are still in PLUS3.',
        'ADD çalıştı, sırada RET var. PLUS3\'ün içinden çıkmadınız.'],
    },
    {
      teaches: 'Back out', kind: 'menu', at: 'backout', also: 'list', text: 0, prog: 0, ic: [3, 1], look: 'line2',
      say: ['Now choose **Back out** in the same **▾** list.',
        'Şimdi aynı **▾** listesinden **Back out**\'u seçin.'],
      then: ['Back out undid both the ADD and the CALL. Back would have undone only the ADD.',
        'Back out, ADD\'i de CALL\'u da geri aldı. Back yalnız ADD\'i geri alırdı.'],
    },
    {
      teaches: 'Step over', kind: 'menu', did: 'Step over', at: 'over', also: 'list', text: 0, prog: 0, ic: [1, 4], look: 'line3',
      say: ['This time do not go in: choose **Step over** in the **▾** list.',
        'Bu kez içeri girmeyin: **▾** listesinden **Step over**\'ı seçin.'],
      then: ['CALL, ADD and RET ran as one step. The blue bar went straight to the line after the CALL.',
        'CALL, ADD ve RET tek adımda çalıştı. Mavi çubuk doğrudan CALL\'dan sonraki satıra geçti.'],
    },
    {
      teaches: 'the whole CALL', sees: 'SP', at: 'current', text: 0, prog: 0, ic: [4, 4],
      say: ['The last part of the box sums up all three: 3 instructions ran, and AX went from 0005 to 0008. Leave the SP line for now.',
        'Kutunun alt kısmı üçünü birden özetler: 3 instruction çalıştı, AX 0005\'ten 0008\'e geçti. SP satırını şimdilik geçin.'],
    },
    {
      teaches: 'loop', arrow: [3, 1], at: 'step', text: 0, prog: 0, ic: [4, 5], look: 'line1',
      say: ['The next one is the JMP. Press **Step**.',
        'Sırada JMP var. **Step**\'e basın.'],
      then: ['You are at the start again. Lines that repeat like this are a **loop**, and the green line on the left marks them.',
        'Yeniden baştasınız. Böyle yinelenen satırlara **loop** denir; soldaki yeşil çizgi onları gösterir.'],
    },
    {
      teaches: 'Next iteration', kind: 'menu', did: 'Next iteration', at: 'iteration', also: 'list', text: 0, prog: 0, ic: [5, 10], look: 'current',
      say: ['Choose **Next iteration** in the **▾** list. It runs the loop once around.',
        '**▾** listesinden **Next iteration**\'ı seçin. Loop\'un bir turunu çalıştırır.'],
      then: ['One turn ran as one step: 5 instructions, 3 on the lines of the loop and 2 in PLUS3.',
        'Bir tur tek adımda çalıştı: 5 instruction, üçü loop\'un satırlarında, ikisi PLUS3\'te.'],
    },
    {
      teaches: 'the end of a loop', at: 'more', text: 0, prog: 0, ic: [10, 10],
      say: ['The last one in the list, **To the loop\'s end**, runs until the loop ends. This loop never ends, so leave it.',
        'Listenin sonundaki **To the loop\'s end**, loop bitene kadar çalıştırır. Bu loop hiç bitmez, ona basmayın.'],
    },
    {
      teaches: null, kind: 'last', at: 'more', text: 0, prog: 0, ic: null,
      say: ['To see inside a CALL press Step. To pass it in one step choose Step over.',
        'Bir CALL\'un içini görmek için Step\'e basın. Tek adımda geçmek için Step over\'ı seçin.'],
    },
  ],
}, {
  id: 'files',
  title: ['The Explorer and saving', 'Explorer ve kaydetme'],
  key: 'HW: LED all on',   // an example of the Explorer: nothing runs in this lesson
  file: 'hw-led-all-on.asm',
  files: 'hardware',
  steps: [
    {
      teaches: 'your own files', at: 'files',
      say: ['Your own files are in **My files**.',
        'Kendi dosyalarınız **My files** klasöründe durur.'],
    },
    {
      teaches: 'the five folders', pic: 'l-folders', at: null,
      say: ['The five folders after it have ready examples, each another kind.',
        'Ondan sonraki beş klasörde hazır örnekler var, her birinde başka türden.'],
    },
    {
      teaches: 'hardware', kind: 'folder', at: 'folder', look: 'folder',
      say: ['Click the **hardware** folder.',
        '**hardware** klasörüne tıklayın.'],
      then: ['It is open. These examples use parts of the board, such as its lights.',
        'Klasör açıldı. Buradaki örnekler, kartın ışıkları gibi parçalarını kullanır.'],
    },
    {
      teaches: 'tab', kind: 'example', at: 'example', look: 'tab',
      say: ['Click **hw-led-all-on.asm**. This program turns on the lights of the board. You need not read it now.',
        '**hw-led-all-on.asm** dosyasına tıklayın. Bu program kartın ışıklarını yakar. İçini şimdi okumanız gerekmez.'],
      then: ['It opened in a tab of its own. Hold the mouse over the tab to see its folder.',
        'Dosya kendi sekmesinde açıldı. Fareyi sekmenin üstünde tutunca klasörü de görünür.'],
    },
    {
      teaches: 'comment', at: 'line1', front: 'example',
      say: ['What comes after a **;** is a **comment**. It is for people, and Assemble skips it.',
        '**;** işaretinden sonrası bir **comment**. İnsanlar için yazılır, Assemble onu atlar.'],
    },
    {
      teaches: 'copy of an example', kind: 'copy', at: 'line1', front: 'example', look: 'mine',
      say: ['Write your name at the end of this line.',
        'Bu satırın sonuna adınızı yazın.'],
      then: ['The example did not change. Your name is in a new copy in My files, and the tab shows that copy.',
        'Örnek değişmedi. Adınız My files\'taki yeni bir kopyada, sekmede de o kopya açık.'],
    },
    {
      teaches: 'kept in the browser', at: 'mine', front: 'copy',
      say: ['The page keeps the files of My files in this browser. They are still there after a reload.',
        'Sayfa, My files\'taki dosyaları bu tarayıcıda saklar. Sayfayı yenileseniz de gitmezler.'],
    },
    {
      teaches: 'only in this browser', at: 'mine', front: 'copy',
      say: ['But they are only there. When the site data of the browser is deleted, they go too.',
        'Ama yalnız orada dururlar. Tarayıcının site verileri silinirse onlar da gider.'],
    },
    {
      teaches: 'Download', kind: 'download', at: 'download', also: 'tab', front: 'copy', look: 'tab',
      say: ['The dot on the tab says there is a change you have not downloaded. Press **Download**.',
        'Sekmedeki nokta, henüz indirmediğiniz bir değişiklik olduğunu söyler. **Download**\'a basın.'],
      then: ['The dot is gone. A copy of the file is in the downloads folder of your computer now.',
        'Nokta gitti. Dosyanın bir kopyası artık bilgisayarınızın indirilenler klasöründe.'],
    },
    {
      teaches: 'Ctrl+S', at: 'download', front: 'copy',
      say: ['The keys **Ctrl+S** download the open file too. On a Mac it is **Cmd+S**.',
        '**Ctrl+S** tuşları da açık dosyayı indirir. Mac\'te **Cmd+S**.'],
    },
    {
      teaches: 'why to download', pic: 'doodles/doodle-tahta', at: null, front: 'copy',
      say: ['A download is your photo of the blackboard. You still have it when the blackboard is wiped.',
        'Dosyayı indirmek, tahtanın fotoğrafını çekmektir. Tahta silinse de sizde kalır.'],
    },
    {
      teaches: 'open a file', at: 'open', front: 'copy',
      say: ['**Open** opens a file of your computer. On another computer you open the downloaded file like this.',
        '**Open** bilgisayarınızdaki bir dosyayı açar. İndirdiğiniz dosyayı başka bir bilgisayarda böyle açarsınız.'],
    },
    {
      teaches: 'new file', at: 'new', front: 'copy',
      say: ['**New** makes a new file in My files. Your own program starts there.',
        '**New**, My files\'ta yeni bir dosya açar. Kendi programınıza oradan başlarsınız.'],
    },
    {
      teaches: null, kind: 'last', at: 'download', sees: 'USB',
      say: ['Before you leave the lab look at the tab: if it has a dot, press Download. Take the downloaded file with you, on a USB stick or by mail.',
        'Laboratuvardan çıkmadan sekmeye bakın, nokta varsa Download\'a basın. İnen dosyayı yanınıza alın, USB ile ya da e-postayla.'],
    },
  ],
}, {
  id: 'serial',
  title: ['Serial and RS-232', 'Seri iletim ve RS-232'],
  key: null, file: null,   // only drawings: nothing of the page is used
  drawn: true,
  steps: [
    {
      teaches: 'cable', pic: 'l-cable', at: null,
      say: ['Your program goes to the board through a cable. The 80286 in the drawing is the processor of the board.',
        'Programınız karta bir kablodan gider. Çizimdeki 80286, kartın işlemcisidir.'],
    },
    {
      teaches: 'bit', pic: 'l-bits', at: null,
      say: ['Inside the computer a number is made of 0s and 1s: 5 is 00000101. Each one is a **bit**, and AL has eight.',
        'Bilgisayarın içinde bir sayı 0 ve 1\'lerden oluşur: 5, 00000101\'dir. Her birine **bit** denir, AL\'de sekiz tane var.'],
    },
    {
      teaches: 'what the bits are worth', pic: 'l-bit-values', at: null,
      say: ['Why is that 5? From the right, the bits are worth 1, 2 and 4. Here the 4 and the 1 are there: 5.',
        'Bu neden 5? Sağdan başlayarak bitler 1, 2 ve 4 eder. Burada 4 ile 1 var: 5.'],
    },
    {
      teaches: 'serial', kind: 'send', pic: 'l-serial', at: null,
      say: ['There is one wire here, and eight bits to send. Press Send.',
        'Burada tek bir tel, gönderilecek sekiz bit var. Gönder\'e basın.'],
      then: ['The bits went one after another over the same wire. This is serial.',
        'Bitler aynı telden sırayla gitti. Buna seri iletim denir.'],
    },
    {
      teaches: 'parallel', kind: 'send', pic: 'l-parallel', at: null,
      say: ['Now every bit has a wire of its own. Press Send.',
        'Şimdi her bitin kendi teli var. Gönder\'e basın.'],
      then: ['The bits left at the same time, which is parallel. If one is late, the number can be read wrong.',
        'Bitler aynı anda çıktı, buna paralel iletim denir. Biri geç kalırsa sayı yanlış okunabilir.'],
    },
    {
      teaches: 'TX', pic: 'l-tx', at: null,
      say: ['The line of the board is serial, so back to one wire. The end the bits go out of is called **TX**.',
        'Kartın hattı seridir, tek tele dönelim. Bitlerin çıktığı uca **TX** denir.'],
    },
    {
      teaches: 'RX', kind: 'send', pic: 'l-rx', at: null,
      say: ['The end the bits come in at is **RX**. Press Send.',
        'Bitlerin girdiği uca **RX** denir. Gönder\'e basın.'],
      then: ['TX of the page is wired to RX of the board.',
        'Sayfanın TX\'i kartın RX\'ine bağlıdır.'],
    },
    {
      teaches: 'the way back', kind: 'send', pic: 'l-back', at: null,
      say: ['The board has something to say too, so there is a second wire. Press Send.',
        'Kartın da söyleyecekleri var, bu yüzden ikinci bir tel var. Gönder\'e basın.'],
      then: ['TX of the board is wired to RX of the page. Both sides can send at the same time.',
        'Kartın TX\'i de sayfanın RX\'ine bağlıdır. İki taraf aynı anda gönderebilir.'],
    },
    {
      teaches: 'intercom', pic: 'l-intercom', at: null,
      say: ['An intercom is wired like this too: what one side says comes out where the other side listens.',
        'Diyafon da böyle bağlıdır: bir tarafın konuştuğu yer, öbür tarafın dinlediği yere gider.'],
    },
    {
      teaches: 'GND', pic: 'l-gnd', at: null,
      say: ['On the wire 0 and 1 are two voltages. The third wire, **GND**, is what both sides count as 0 volts.',
        'Telde 0 ve 1, iki ayrı voltajdır. Üçüncü tel **GND**, iki tarafın da 0 volt saydığı ortak teldir.'],
    },
    {
      teaches: 'RS', pic: 'l-rs232', at: null,
      say: ['The rules of the line to the board, such as its voltages, are called **RS-232**. They are from 1960, and still in use.',
        'Sayfa ile kart arasındaki hattın voltaj gibi kurallarına **RS-232** denir. 1960\'tan kalmadır, bugün de kullanılır.'],
    },
    {
      teaches: 'baud', pic: 'l-baud', at: null,
      say: ['On this line the number of bits in a second is called **baud**. In step 4 the bits went at 4 baud, and the line of the board is 9600 baud.',
        'Bu hatta bir saniyede giden bit sayısına **baud** denir. 4. adımda bitler 4 baud hızla gitti, kartın hattı ise 9600 baud.'],
    },
    {
      teaches: 'how long a bit is', pic: 'l-bit-time', at: null,
      say: ['So one bit is on the wire for a very short time: about 104 microseconds, a ten-thousandth of a second.',
        'Yani bir bit telde çok kısa süre kalır: yaklaşık 104 mikrosaniye, saniyenin on binde biri.'],
    },
    {
      teaches: 'the name baud', pic: 'l-baudot', at: null,
      say: ['The name comes from Émile Baudot. On his telegraph of the 1870s you pressed some of five keys together for a letter.',
        'Baud adı Émile Baudot\'dan gelir. Onun 1870\'lerdeki telgrafında bir harf için beş tuştan bazılarına birlikte basılırdı.'],
    },
    {
      teaches: null, kind: 'last', pic: 'l-gnd', at: null,
      say: ['Three wires in one cable: one there, one back, and GND. The bits go one by one, 9600 in a second.',
        'Tek kabloda üç tel: biri gidiş, biri dönüş, biri de GND. Bitler sırayla gider, saniyede 9600 tane.'],
    },
  ],
}, {
  id: 'frame',
  title: ['The frame', 'Frame'],
  key: null, file: null,
  drawn: true,
  steps: [
    {
      teaches: 'letter', pic: 'l-letter', at: null,
      say: ['The page and the board send each other letters. A letter is eight bits too: P is 01010000.',
        'Sayfa ile kart birbirine harf gönderir. Bir harf de sekiz bittir: P, 01010000\'dır.'],
    },
    {
      teaches: 'idle line', pic: 'l-idle', at: null,
      say: ['This line shows the bit on the wire: up is 1, down is 0. With nothing to send it waits at 1.',
        'Bu çizgi teldeki biti gösterir: yukarısı 1, aşağısı 0. Gönderilecek bir şey yokken 1\'de bekler.'],
    },
    {
      teaches: 'start bit', kind: 'send', pic: 'l-start', at: null,
      say: ['How does the other side know that a letter is coming? Press Send.',
        'Karşı taraf bir harfin geldiğini nereden anlar? Gönder\'e basın.'],
      then: ['The line fell to 0. This is the **start bit**: a letter comes after it.',
        'Hat 0\'a indi. Bu, **start bit**: arkasından bir harf gelir.'],
    },
    {
      teaches: 'own clocks', pic: 'l-proctor', at: null,
      say: ['The start bit is like the start of an exam. After it each side counts the bits by its own clock.',
        'Start bit, sınavın başlaması gibidir. Ondan sonra iki taraf da bitleri kendi saatiyle sayar.'],
    },
    {
      teaches: 'data bit', kind: 'send', pic: 'l-data', at: null,
      say: ['Now the eight bits of P. Press Send.',
        'Şimdi sıra P\'nin sekiz bitinde. Gönder\'e basın.'],
      then: ['These are the **data bit**s. The rightmost goes first, so P is 0 0 0 0 1 0 1 0 on the wire.',
        'Bunlara **data bit** denir. En sağdakinden başlanır, bu yüzden P telde 0 0 0 0 1 0 1 0 olur.'],
    },
    {
      teaches: 'stop bit', kind: 'send', pic: 'l-stop', at: null,
      say: ['The letter is over. Press Send to see how it ends.',
        'Harf nasıl biter? Görmek için Gönder\'e basın.'],
      then: ['The line went back to 1 and stayed there for two bits. Each of them is a **stop bit**.',
        'Hat 1\'e döndü ve iki bit boyu orada kaldı. Bunların her biri bir **stop bit**.'],
    },
    {
      teaches: 'the pause', pic: 'l-dictation', at: null,
      say: ['The line rests at 1 so that the next start bit can be seen. A teacher who dictates pauses between words too.',
        'Hat 1\'de durur ki sonraki start bit görülsün. Dikte yaptıran öğretmen de kelimeler arasında böyle durur.'],
    },
    {
      teaches: 'frame', kind: 'send', pic: 'l-frame', at: null,
      say: ['Now one letter from start to end. Press Send.',
        'Şimdi bir harf, baştan sona. Gönder\'e basın.'],
      then: ['All of this is one **frame**: 1 start bit, 8 data bits and 2 stop bits. It makes 11 bits.',
        'Bunun tamamı bir **frame**: 1 start bit, 8 data bit ve 2 stop bit. Toplam 11 bit.'],
    },
    {
      teaches: '8N2', pic: 'l-8n2', at: null,
      say: ['This shape has a short name: **8N2**. The N is for no parity, which is an extra bit that helps to find errors.',
        'Bu düzenin kısa adı **8N2**. N, none demek: hatayı fark etmeye yarayan ek bit, yani parity, yok.'],
    },
    {
      teaches: 'same settings', pic: 'l-match', at: null,
      say: ['Both sides must use the same speed and the same 8N2. If the speeds differ, the letters read make no sense.',
        'İki tarafta da hız ve 8N2 aynı olmalı. Hızlar farklıysa anlamsız harfler okunur.'],
    },
    {
      teaches: 'how long a letter is', pic: 'l-frame-time', at: null,
      say: ['At 9600 baud a frame lasts about 1.146 milliseconds. At most 872 letters fit in a second.',
        '9600 baud\'da bir frame yaklaşık 1,146 milisaniye sürer. Bir saniyeye en çok 872 harf sığar.'],
    },
    {
      teaches: 'the Teletype', pic: 'l-teletype', at: null,
      say: ['The Teletype Model 33 of 1963 typed the letters that came over a wire. Its frame had 11 bits too.',
        '1963\'teki Teletype Model 33, telden gelen harfleri kağıda basardı. Onun frame\'i de 11 bitten oluşurdu.'],
    },
    {
      teaches: 'voltages', pic: 'l-voltage', at: null,
      say: ['The lines so far showed the value of a bit. Its voltage is the other way up: 1 is minus, 0 is plus.',
        'Önceki çizgiler bitin değerini gösteriyordu. Voltajı ise ters durur: 1 eksi, 0 artı voltajdır.'],
    },
    {
      teaches: null, kind: 'last', pic: 'l-frame-all', at: null,
      say: ['Each letter goes in a frame like this one: start bit, eight data bits, two stop bits.',
        'Her harf böyle bir frame içinde gider: start bit, sekiz data bit, iki stop bit.'],
    },
  ],
}, {
  id: 'device',
  title: ['Device and PAT:', 'Device ve PAT:'],
  key: null, file: null,
  drawn: true,   // no board is needed: it is in the drawings
  steps: [
    {
      teaches: 'converter', pic: 'l-usb', at: null, sees: 'USB',
      say: ['A laptop has no RS-232 plug, it has USB. A converter goes between it and the board.',
        'Laptopta RS-232 fişi yok, USB var. Kartla arasına bir çevirici girer.'],
    },
    {
      teaches: 'what it does', pic: 'l-grandchild', at: null,
      say: ['The converter is like a grandchild on the phone. The same words go on to Grandpa, only louder.',
        'Çevirici, telefondaki sözü dedesine yüksek sesle aktaran torun gibidir. Söz aynı kalır.'],
    },
    {
      teaches: 'plug', pic: 'l-plug', at: null,
      say: ['The plug on its RS-232 side has nine pins. You know three of them: 2 is RX, 3 is TX and 5 is GND.',
        'Çeviricinin RS-232 fişinde dokuz uç var. Üçünü biliyorsunuz: 2 RX, 3 TX, 5 GND.'],
    },
    {
      teaches: 'port', pic: 'l-ports', at: null,
      say: ['A port is a door through which the computer talks to a device. The browser lists them, and the converter is one.',
        'Port, bilgisayarın bir aygıtla konuştuğu kapıdır. Tarayıcı portları listeler, çevirici de bir satırdır.'],
    },
    {
      teaches: 'driver', pic: 'l-driver', at: null,
      say: ['The computer knows it by its driver, a small program. With no driver it is not in the list.',
        'Bilgisayar çeviriciyi sürücüsüyle, yani küçük bir programla tanır. Sürücü yoksa çevirici listede çıkmaz.'],
    },
    {
      teaches: 'Device', at: 'device',
      say: ['In Chrome or Edge, with the cable plugged in, you press **Device**. For now only see where it is.',
        'Chrome ya da Edge\'de, kablo takılıyken **Device**\'a basarsınız. Şimdilik yalnız yerini görün.'],
    },
    {
      teaches: 'connected', kind: 'send', pic: 'l-port', at: null, btn: ['Connect', 'Bağlan'], sees: 'BOARD',
      say: ['Say the board is plugged in and you pressed Device. The port list is open: press Connect.',
        'Kartı taktığınızı ve Device\'a bastığınızı düşünün. Port listesi açıldı: Bağlan\'a basın.'],
      then: ['The board is connected. The Device button is now Disconnect, and the lower left says BOARD.',
        'Kart bağlandı. Device düğmesi Disconnect\'e döndü, sol altta da BOARD yazıyor.'],
    },
    {
      teaches: 'state', at: 'state', sees: 'BOARD',
      say: ['On the page the word BOARD comes here. It says that the board is connected.',
        'BOARD yazısı sayfada burada çıkar. Kartın bağlı olduğunu söyler.'],
    },
    {
      teaches: 'monitor', pic: 'l-monitor', at: null, sees: ['komut', 'PAT'],   // a command of the monitor, not an instruction
      say: ['The small program in the board is called the **monitor**, though it is no screen. When ready it writes PAT: and takes short commands.',
        'Kartın içindeki küçük programın adı **monitor**, ama ekran değildir. Hazır olunca PAT: yazar ve kısa komutlar alır.'],
    },
    {
      teaches: 'Terminal', at: 'terminal',
      say: ['What the board writes comes to the **Terminal**. It opens by itself when a board connects.',
        'Kartın yazdıkları **Terminal**\'e gelir. Kart bağlanınca kendiliğinden açılır.'],
    },
    {
      teaches: 'PAT', kind: 'send', pic: 'l-pat', at: null, btn: ['PAT RESET', 'PAT RESET'], sees: ['RESET', 'komut'],
      say: ['When you connect, the monitor writes nothing. The button that starts it again is on the board, not the Reset of the page: press PAT RESET.',
        'Bağlanınca monitor bir şey yazmaz. Onu baştan başlatan düğme kartta, sayfadaki Reset değil: PAT RESET\'e basın.'],
      then: ['The board wrote **PAT:**. The monitor is ready and waits for a command.',
        'Kart **PAT:** yazdı. Monitor hazır, komut bekliyor.'],
    },
    {
      teaches: 'FF', pic: 'l-ff', at: null,
      say: ['**[FF]** is short for form feed, the sign for a new page. The Terminal shows a sign it cannot print like this.',
        '**[FF]**, form feed\'in kısası: yeni sayfa işareti. Terminal, yazılamayan işaretleri böyle gösterir.'],
    },
    {
      teaches: 'what PAT means', pic: 'l-shop', at: null,
      say: ['PAT: is the board\'s way to say: what can I get you? It is your turn then.',
        'PAT: yazısı, bakkalın "Buyrun?" demesi gibidir. Artık sıra sizdedir.'],
    },
    {
      teaches: 'the Woz Monitor', pic: 'l-woz', at: null, sees: 'komut',
      say: ['A program that waits for a command is an old idea. The Woz Monitor of the Apple I wrote a \\ in 1976 and waited for a command too.',
        'Komut bekleyen program eski bir fikirdir. Apple I\'in Woz Monitor\'ü de 1976\'da \\ yazıp komut beklerdi.'],
    },
    {
      teaches: null, kind: 'last', pic: 'l-order', at: null, sees: 'RESET',
      say: ['Plug in the converter, connect with Device, press PAT RESET. No PAT:? Look at the cables, the driver and the port.',
        'Çeviriciyi takın, Device ile bağlanın, PAT RESET\'e basın. PAT: gelmezse kablolara, sürücüye ve porta bakın.'],
    },
  ],
}, {
  id: 'upload',
  title: ['Upload and Run', 'Upload and Run'],
  key: null, file: null,
  drawn: true,   // the program is the one of the fifth lesson
  steps: [
    {
      teaches: 'Upload and Run', at: 'upload',
      say: ['**Upload and Run** sends your program to the board. Connect the board with Device first.',
        '**Upload and Run** programınızı karta gönderir. Önce kartı Device ile bağlayın.'],
    },
    {
      teaches: 'three jobs', pic: 'l-up3', at: null,
      say: ['One press does three jobs. If Assemble finds an error, nothing goes to the board.',
        'Tek basış üç iş yapar. Assemble hata bulursa karta hiçbir şey gitmez.'],
    },
    {
      teaches: 'byte', pic: 'l-six', at: null,
      say: ['Machine code goes to the board. Each code is eight bits, which is a **byte**. The program of lesson 5 has six.',
        'Karta makine kodu gider. Her kod sekiz bittir, buna **byte** denir. Beşinci dersin programında altı byte var.'],
    },
    {
      teaches: 'fresh PAT', kind: 'send', pic: 'l-ask', at: null, btn: ['Upload and Run', 'Upload and Run'],
      say: ['Say a board is connected. Press Upload and Run and watch the Terminal.',
        'Kartın bağlı olduğunu düşünün. Upload and Run\'a basıp Terminal\'i izleyin.'],
      then: ['The page asked the board first, and the board wrote a fresh PAT:. The page waits for it, not you: it does not trust the old one.',
        'Sayfa önce kartı yokladı, kart da yeni bir PAT: yazdı. Bunu siz değil sayfa bekler, ekrandaki eskisine güvenmez.'],
    },
    {
      teaches: 'offset', pic: 'l-offset', at: null,
      say: ['The place of your program on the board is 0080:0100. You know the right half, 0100. Its name is **offset**.',
        'Programınızın karttaki yeri 0080:0100\'dır. Sağ yarısını biliyorsunuz, 0100. Onun adı **offset**.'],
    },
    {
      teaches: 'segment', pic: 'l-segoff', at: null,
      say: ['The left half, 0080, says which part of the board the program is in. Its name is **segment**.',
        'Sol yarısı, yani 0080, programın kartın hangi bölümünde durduğunu söyler. Onun adı **segment**.'],
    },
    {
      teaches: 'the real place', pic: 'l-segadd', at: null, sees: 'offset',
      say: ['The two make one real place: put a 0 at the end of the segment and add the offset.',
        'İkisinden gerçek yer çıkar: segmentin sonuna bir 0 ekleyin, offset ile toplayın.'],
    },
    {
      teaches: 'the C command', pic: 'l-c', at: null,
      say: ['Now the page sends **C 0080:0100**: write from this place on.',
        'Şimdi sayfa **C 0080:0100** gönderir: bu yerden başlayarak yaz.'],
    },
    {
      teaches: 'one by one', kind: 'send', pic: 'l-bytes', at: null,
      say: ['The bytes go one by one. Press Send.',
        'Byte\'lar tek tek gider. Gönder\'e basın.'],
      then: ['After each byte the board wrote a colon to ask for the next one. All six are on the board now.',
        'Kart her byte\'tan sonra iki nokta yazıp sıradakini istedi. Artık altısı da kartta.'],
    },
    {
      teaches: 'the G command', kind: 'send', pic: 'l-go', at: null, btn: ['G', 'G'], sees: 'komut',
      say: ['The last command is **G 0080:0100**: run from there. The page sends it by itself, but here press G.',
        'Son komut **G 0080:0100**: oradan çalıştır. Gerçekte sayfa gönderir, burada G düğmesine basın.'],
      then: ['The program runs on the board now. It ends in a JMP, so it never stops, and the board writes no PAT:.',
        'Program artık kartta çalışıyor. Sonunda JMP var, bu yüzden hiç bitmez ve kart PAT: yazmaz.'],
    },
    {
      teaches: 'three results', pic: 'l-out', at: null,
      say: ['After G the Terminal shows one of three results. The program of lesson 5 gives the second: its loop never ends.',
        'G\'den sonra Terminal üç sonuçtan birini yazar. Beşinci dersin programında ikincisi çıkar: loop\'u hiç bitmez.'],
    },
    {
      teaches: 'back to the monitor', pic: 'l-out', at: null,
      say: ['The first one comes from a program that goes back to the monitor at its end. Then the monitor writes PAT: again.',
        'Birincisi, işi bitince monitor\'e dönen programlarda çıkar. O zaman monitor yeniden PAT: yazar.'],
    },
    {
      teaches: 'busy board', pic: 'l-runner', at: null,
      say: ['A board that runs a loop does not hear the page, like a runner with headphones.',
        'Loop\'ta dönen bir kart sayfayı duymaz, kulaklıkla koşan biri gibi.'],
    },
    {
      teaches: 'stop it', kind: 'send', pic: 'l-stop-reset', at: null, btn: ['PAT RESET', 'PAT RESET'], sees: 'RESET',
      say: ['What stops it is PAT RESET. Press it.',
        'Onu durduran PAT RESET\'tir. Basın.'],
      then: ['The program stopped, and a fresh PAT: came. Pressing it before every upload is the safe way.',
        'Program durdu, yeni bir PAT: geldi. Her yüklemeden önce basmak en güvenlisidir.'],
    },
    {
      teaches: null, kind: 'last', pic: 'l-up-order', at: null, sees: 'RESET',
      say: ['Before every upload you press PAT RESET and wait for PAT:. After Upload and Run the page waits by itself.',
        'Her yüklemeden önce PAT RESET\'e basıp PAT: gelmesini siz beklersiniz. Upload and Run\'dan sonra sayfa kendisi bekler.'],
    },
  ],
}, {
  id: 'board-errors',
  title: ['Error U01 and ERROR 30', 'Error U01 ve ERROR 30'],
  key: null, file: null,
  drawn: true,   // it goes on where the upload lesson stopped
  steps: [
    {
      teaches: 'U01', kind: 'send', pic: 'l-u01', at: null, btn: ['Upload and Run', 'Upload and Run'], sees: 'RESET',
      say: ['The program of the last lesson still runs on the board. Do not press PAT RESET this time: press Upload and Run.',
        'Geçen dersin programı kartta çalışıyor. Bu kez PAT RESET\'e basmadan Upload and Run\'a basın.'],
      then: ['The board is busy with its loop, so it did not answer. The page gave up the upload and wrote **Error U01**.',
        'Kart kendi loop\'uyla meşgul, cevap vermedi. Sayfa da yüklemeyi bıraktı ve **Error U01** yazdı.'],
    },
    {
      teaches: 'error codes', pic: 'l-code', at: null,
      say: ['Every error the page writes about the board has a code like this. U is for upload, and the sentence beside the code says what to do.',
        'Sayfanın kartla ilgili yazdığı her hatanın böyle bir kodu var. U yükleme demektir, kodun yanındaki cümle de ne yapacağınızı söyler.'],
    },
    {
      teaches: 'back at PAT', kind: 'send', pic: 'l-u01-fix', at: null, btn: ['PAT RESET', 'PAT RESET'], sees: 'RESET',
      say: ['The sentence of U01 says: press PAT RESET. Do it now.',
        'U01\'in cümlesi PAT RESET\'e basın diyor. Şimdi basın.'],
      then: ['The program stopped, and the page says the board is ready again. Now you can upload.',
        'Program durdu, sayfa da kartın yeniden hazır olduğunu yazdı. Artık yükleyebilirsiniz.'],
    },
    {
      teaches: 'waits', pic: 'l-waits', at: null,
      say: ['The page waits for an answer at every step of an upload. If none comes, you see what is below that step.',
        'Sayfa yüklemenin her adımında cevap bekler. Cevap gelmezse o adımın altındaki yazıyı görürsünüz.'],
    },
    {
      teaches: 'no reply', pic: 'l-mark', at: null,
      say: ['A byte with no answer does not stop the upload. The page puts **[!]** after it and warns at the end: if the program acts odd, upload again.',
        'Cevabı gelmeyen bir byte yüklemeyi durdurmaz. Sayfa ardına **[!]** koyar, sonda uyarır: program tuhaf davranırsa yeniden yükleyin.'],
    },
    {
      teaches: 'ORG', pic: 'l-org', at: null,
      say: ['**ORG** at the top of a program says where it goes, and without one that is 0100. After ORG 0500H it is 0500.',
        'Programın başındaki **ORG**, nereye yazılacağını söyler. ORG yoksa 0100\'e yazılır, ORG 0500H derseniz 0500\'e.'],
    },
    {
      teaches: 'two pieces', pic: 'l-two-org', at: null, sees: 'komut',
      say: ['A program may have more than one ORG. Each piece goes with a C of its own, and G goes to the piece with the first instruction.',
        'Bir programda birden çok ORG olabilir. Her parça kendi C komutuyla gider, G de ilk instruction\'ın olduğu parçaya.'],
    },
    {
      teaches: 'not tried on a board yet', pic: 'l-two-org', at: null, sees: 'komut',
      say: ['Programs at 0100 were seen running on the board. Another place, or two ORGs, has not been tried on a board yet.',
        '0100\'e yazılan programların kartta çalıştığı görüldü. Başka bir yer ya da iki ORG henüz kartta denenmedi.'],
    },
    {
      teaches: 'a command of your own', pic: 'l-type', at: null, sees: 'komut',
      say: ['You can type a command in the Terminal yourself, for example **G 0080:0100**.',
        'Terminal\'e komutu siz de yazabilirsiniz, örneğin **G 0080:0100**.'],
    },
    {
      teaches: 'ERROR', kind: 'send', pic: 'l-e30', at: null, btn: ['Enter', 'Enter'], sees: 'komut',
      say: ['Say you typed a place with no program, 0500. Press Enter.',
        'Diyelim programın olmadığı bir yer yazdınız, 0500. Enter\'a basın.'],
      then: ['Your program is not there, only odd bytes. The board met one it does not know and wrote **ERROR 30**.',
        'Orada programınız yok, rastgele byte\'lar var. Kart tanımadığı birine rastladı ve **ERROR 30** yazdı.'],
    },
    {
      teaches: 'who writes it', pic: 'l-who', at: null,
      say: ['Error U01 is written by the page, ERROR 30 by the board. If the board writes one after Upload and Run, the page adds Error B01.',
        'Error U01\'i sayfa yazar, ERROR 30\'u kart. Upload and Run\'dan sonra kart hata yazarsa sayfa da Error B01 yazar.'],
    },
    {
      teaches: 'the same place', pic: 'l-same-place', at: null,
      say: ['With ERROR 30, look at the Terminal. The place after C and G must be the one in your ORG, or 0100 without an ORG.',
        'ERROR 30 görünce Terminal\'e bakın. C ve G\'den sonraki yer, ORG\'unuzdaki yer olmalı, ORG yoksa 0100.'],
    },
    {
      teaches: 'old copy', pic: 'l-reload', at: null,
      say: ['If your ORG is right and C shows another place, the browser has an old copy of the page. Reload it with **Ctrl+Shift+R**, your files stay.',
        'ORG\'unuz doğru ama C başka bir yer gösteriyorsa tarayıcı sayfanın eski kopyasını açmıştır. **Ctrl+Shift+R** ile yenileyin, dosyalarınız durur.'],
    },
    {
      teaches: 'past the end', pic: 'l-past-end', at: null,
      say: ['If ORG, C and G name the same place, look at the end of your program. With no JMP and no way back to the monitor there, the processor runs on past it.',
        'ORG, C ve G aynı yeri gösteriyorsa programınızın sonuna bakın. Sonda JMP ya da monitor\'e dönüş yoksa işlemci programın ötesine geçer.'],
    },
    {
      teaches: null, kind: 'last', pic: 'l-fixes', at: null, sees: 'RESET',
      say: ['An error is not the end: read the code, do what it says, press PAT RESET and upload again.',
        'Hata yolun sonu değildir: kodu okuyun, dediğini yapın, PAT RESET\'e basıp yeniden yükleyin.'],
    },
  ],
}, {
  id: 'board-mode',
  title: ['Board mode and error codes', 'Kart modu ve hata kodları'],
  key: null, file: null,
  drawn: true,
  steps: [
    {
      teaches: 'board mode', kind: 'send', pic: 'l-lock', at: null, btn: ['Connect', 'Bağlan'],
      say: ['When a board connects, one more thing changes on the page. Press Connect.',
        'Kart bağlanınca sayfada bir şey daha değişir. Bağlan\'a basın.'],
      then: ['The Debug panel is locked. What you upload runs on the board. While it runs, the board does not send what is in its boxes.',
        'Debug paneli kilitlendi. Yüklediğiniz program kartta çalışır. O sırada kart, kutularındaki sayıları göndermez.'],
    },
    {
      teaches: 'what stays open', pic: 'l-open-shut', at: null,
      say: ['Only the simulator\'s buttons close. You can still write a program, press Assemble and upload.',
        'Yalnız simülatörün düğmeleri kapanır. Program yazabilir, Assemble\'a basabilir, yükleyebilirsiniz.'],
    },
    {
      teaches: 'Simulate anyway', kind: 'send', pic: 'l-anyway', at: null, btn: ['Simulate anyway', 'Simulate anyway'],
      say: ['To use the simulator again you can press Disconnect. With **Simulate anyway** the board stays connected: press it.',
        'Simülatöre dönmek için Disconnect\'e basabilirsiniz. **Simulate anyway** ile kart bağlı kalır: ona basın.'],
      then: ['The panel is open again and shows the numbers of the simulator, not of the board. The next upload locks it again.',
        'Panel yeniden açıldı, kartın değil simülatörün sayılarını gösterir. Bir sonraki yükleme onu yeniden kilitler.'],
    },
    {
      teaches: 'the label with no board', pic: 'l-pill-sim', at: null, sees: ['READY', 'RUNNING'],
      say: ['You know the word at the lower left. With no board it tells about the simulator, for example READY or RUNNING.',
        'Sol alttaki durum yazısını biliyorsunuz. Kart yokken simülatörü anlatır, örneğin READY ya da RUNNING.'],
    },
    {
      teaches: 'the label with a board', kind: 'send', pic: 'l-pill-board', at: null, btn: ['Upload and Run', 'Upload and Run'], sees: ['BOARD', 'RUNNING', 'RESET'],
      say: ['While the panel is locked it shows what the board is doing. Press Upload and Run and watch it.',
        'Panel kilitliyken kartın ne yaptığını gösterir. Upload and Run\'a basıp yazıyı izleyin.'],
      then: ['While it says BOARD RUNNING the board does not listen. Press PAT RESET before the next upload.',
        'BOARD RUNNING yazarken kart dinlemez. Bir sonraki yüklemeden önce PAT RESET\'e basın.'],
    },
    {
      teaches: 'the letters', pic: 'l-families', at: null,
      say: ['You know U01 and B01. The letter of a code tells what kind of trouble it is, and there are five.',
        'U01 ve B01\'i biliyorsunuz. Koddaki harf, sorunun türünü söyler. Beş harf var.'],
    },
    {
      teaches: 'codes with C', pic: 'l-c-codes', at: null,
      say: ['C is for the connection. With C01 another tab of the browser or another program is probably holding the port.',
        'C, bağlantı demektir. C01\'de portu tarayıcının başka bir sekmesi ya da başka bir program tutuyordur.'],
    },
    {
      teaches: 'codes with A', pic: 'l-a-codes', at: null,
      say: ['With an A code nothing went to the board. For example A02: Assemble found an error in your program.',
        'A kodunda karta hiçbir şey gitmemiştir. Örneğin A02: Assemble programınızda hata bulmuştur.'],
    },
    {
      teaches: 'codes with W', pic: 'l-noise', at: null,
      say: ['W is only a warning, and the page goes on. W01 says there was noise on the line: if it repeats, look at the cable.',
        'W yalnız bir uyarıdır, sayfa işini sürdürür. W01 hatta cızırtı olduğunu söyler: tekrarlarsa kabloya bakın.'],
    },
    {
      teaches: 'the whole list', at: 'menu',
      say: ['The list of all the codes is on GitHub, the site that keeps the source code of this page. Open **Source code** in this menu: it is in the folder docs, in the file hardware-guide.',
        'Bütün kodların listesi GitHub\'da, sayfanın kaynak kodunun durduğu sitede. Bu menüden **Source code**\'u açın: docs klasöründe, hardware-guide dosyasında.'],
    },
    {
      teaches: 'Copy', pic: 'l-copy', at: null,
      say: ['If you cannot solve an error, press **Copy** in the Terminal. It copies the log and puts the last code and upload on top.',
        'Bir hatayı çözemezseniz Terminal\'deki **Copy**\'ye basın. Kaydı kopyalar, başına son kodu ve yüklemeyi ekler.'],
    },
    {
      teaches: 'ask first', pic: 'l-issue', at: null,
      say: ['Show the log to the lab assistant first.',
        'Kaydı önce laboratuvar asistanına gösterin.'],
    },
    {
      teaches: 'report it', pic: 'l-issue', at: null,
      say: ['If that does not help, open an issue on GitHub, a report of the problem. Anyone can read it, and the log has the bytes of your program: no homework.',
        'O da çözemezse GitHub\'da bir issue, yani sorun kaydı açın. Onu herkes okur, kayıtta programınızın byte\'ları da var: ödevse koymayın.'],
    },
    {
      teaches: null, kind: 'last', pic: 'l-three', at: null,
      say: ['When something goes wrong: look at the lower left, read the letter, do what the sentence says.',
        'Bir şey ters giderse: durum yazısına bakın, harfi okuyun, cümlenin dediğini yapın.'],
    },
  ],
}, {
  id: 'sim-then-board',
  title: ['Simulator first, then the board', 'Önce simülatör, sonra kart'],
  key: null, file: null,
  drawn: true,
  steps: [
    {
      teaches: 'the page on the map', pic: 'l-map-page', at: null,
      say: ['This lesson puts what you know into one drawing. It starts with the page: you write and try your program there.',
        'Bu ders bildiklerinizi tek bir çizimde toplar. Çizim sayfayla başlar: programı orada yazar ve denersiniz.'],
    },
    {
      teaches: 'the way on the map', pic: 'l-map-cable', at: null, sees: ['USB', 'RS'],
      say: ['Then comes the way to the board: USB, the converter and the RS-232 cable. On the RS-232 cable the bits go as 9600 8N2.',
        'Sonra karta giden yol gelir: USB, çevirici ve RS-232 kablosu. RS-232 kablosunda bitler 9600 8N2 ile gider.'],
    },
    {
      teaches: 'the board on the map', pic: 'l-map-board', at: null, sees: ['PAT', 'RESET'],
      say: ['At the end is the board. The monitor waits in it, and after PAT RESET it writes PAT:.',
        'Yolun sonunda kart var. İçinde monitor bekler, PAT RESET\'e basınca PAT: yazar.'],
    },
    {
      teaches: 'the whole map', kind: 'send', pic: 'l-map-all', at: null, btn: ['Upload and Run', 'Upload and Run'],
      say: ['Now all of it at once. Press Upload and Run and follow the bytes.',
        'Şimdi hepsi birlikte. Upload and Run\'a basın ve byte\'ları izleyin.'],
      then: ['The bytes went to the board through the cable, and its replies came back the same way. This is the whole way.',
        'Byte\'lar kablodan karta gitti, kartın cevapları aynı yoldan döndü. Yolun tamamı bu.'],
    },
    {
      teaches: 'without a board', pic: 'l-home', at: null,
      say: ['You do not need a board to write a program. The simulator runs in any browser, at home too.',
        'Program yazmak için kart gerekmez. Simülatör her tarayıcıda çalışır, evde de.'],
    },
    {
      teaches: 'the same file', pic: 'l-file', at: null,
      say: ['Take the file you downloaded to the board, and open it there. You do not write the program again.',
        'İndirdiğiniz dosyayı kartın başına götürüp orada açın. Programı yeniden yazmazsınız.'],
    },
    {
      teaches: 'at the board', pic: 'l-lab', at: null, sees: ['PAT'],
      say: ['At the board the order is always the same. Before every upload wait for a new PAT:.',
        'Kartın başında sıra hep aynıdır. Her yüklemeden önce yeni bir PAT: bekleyin.'],
    },
    {
      teaches: 'what only the board has', pic: 'l-inputs', at: null,
      say: ['Some programs read a part of the board, such as its knob. The simulator has no knob and always reads 128. Turn the knob on the board.',
        'Bazı programlar kartın bir parçasını okur, örneğin çevirmeli düğmesini. Simülatörde o düğme yoktur, hep 128 okunur. Düğmeyi kartta çevirin.'],
    },
    {
      teaches: 'back to the simulator', pic: 'l-back-sim', at: null,
      say: ['If the result on the board is wrong, press **Simulate anyway** and follow it with Step. While a program runs, the board does not show boxes like AL, the simulator does.',
        'Karttaki sonuç yanlışsa **Simulate anyway**\'e basıp Step ile izleyin. Program çalışırken kart AL gibi kutuları göstermez, simülatör gösterir.'],
    },
    {
      teaches: 'what you can do now', pic: 'l-abilities', at: null,
      say: ['Look at what you can do now. At the end of each line is its lesson. To open one, press the name of the lesson on any first step.',
        'Artık yapabildiklerinize bakın. Satırın sonunda dersi yazıyor. Açmak için herhangi bir dersin ilk adımında ders adına basın.'],
    },
    {
      teaches: null, kind: 'last', pic: 'doodles/doodle-final', at: null, sees: ['PAT', 'RESET'],
      say: ['Simulator first, then the board. And before every upload, PAT RESET.',
        'Önce simülatör, sonra kart. Her yüklemeden önce de PAT RESET.'],
    },
  ],
}, {
  id: 'regions',
  title: ['A step of your own', 'Kendi adımınız'],
  key: 'Fifteenth lesson',
  file: 'fifteenth-lesson.asm',
  program: 'AGAIN:  MOV     AL,1\n;@step\n        ADD     AL,2\n        ADD     AL,2\n        ADD     AL,2\n;@end\n        JMP     AGAIN\n',
  form: /^AGAIN: ?MOV AL ?, ?0*1H?\nADD AL ?, ?0*2H?\nADD AL ?, ?0*2H?\nADD AL ?, ?0*2H?\nJMP AGAIN$/,
  bytes: /^176,1\n4,2\n4,2\n4,2\n235,246$/,
  steps: [
    {
      teaches: null, kind: 'open', at: 'program', text: 0, prog: 0, ic: [0, 0], look: 'program',
      say: ['A Step runs one instruction. You can also make a longer step of your own. Press Open it here.',
        'Step tek bir instruction çalıştırır. Daha uzun bir adımı kendiniz de tanımlayabilirsiniz. Buradaki Aç düğmesine basın.'],
      then: ['The program puts 1 in AL, then adds 2 three times. Two lines in it are new.',
        'Program AL\'ye 1 koyar, sonra üç kez 2 ekler. İçinde yeni iki satır var.'],
    },
    {
      teaches: 'region', at: 'line2', text: 0, prog: 0, ic: [0, 0],
      say: ['**;@step** is one of them: your step starts here. Like a comment it makes no machine code, but Step knows it.',
        'Biri **;@step**: adımınız burada başlar. Comment gibi makine kodu üretmez, ama Step onu tanır.'],
    },
    {
      teaches: 'the end of a region', at: 'line6', text: 0, prog: 0, ic: [0, 0],
      say: ['The other is **;@end**: your step ends here. The three ADDs are between the two.',
        'Öbürü **;@end**: adımınız burada biter. Üç ADD ikisinin arasında.'],
    },
    {
      teaches: null, at: 'step', text: 0, prog: 0, ic: [0, 1], look: 'line3',
      say: ['Press **Step** once.',
        'Bir kez **Step**\'e basın.'],
      then: ['AL is 01. The blue bar is at the first ADD, the start of your step.',
        'AL 01 oldu. Mavi çubuk ilk ADD\'de, yani adımınızın başında.'],
    },
    {
      teaches: 'a step of your own', did: 'Region', at: 'step', text: 0, prog: 0, ic: [1, 4], look: 'al',
      say: ['Press **Step** once more and watch AL.',
        'Bir kez daha **Step**\'e basın, AL\'yi izleyin.'],
      then: ['One Step ran all three ADDs: AL went from 01 to 07.',
        'Tek Step üç ADD\'i birden çalıştırdı: AL 01\'den 07\'ye geçti.'],
    },
    {
      teaches: 'the name of a region', at: 'current', text: 0, prog: 0, ic: [4, 4],
      say: ['The box calls it **Region**, a part of the program: 3 instructions ran.',
        'Kutu buna **Region** der, yani programın bir bölümü: 3 instruction çalıştı.'],
    },
    {
      teaches: 'one Back over a region', at: 'back', text: 0, prog: 0, ic: [4, 1], look: 'al',
      say: ['Press **← Back** once.',
        'Bir kez **← Back**\'e basın.'],
      then: ['One Back undid all three ADDs: AL is 01 again.',
        'Tek Back üç ADD\'i de geri aldı: AL yeniden 01.'],
    },
    {
      teaches: 'where to put the marks', at: 'line2', text: 0, prog: 0, ic: [1, 1],
      say: ['Put the two marks around lines that you know work. Then press Assemble.',
        'İki işareti, doğru çalıştığını bildiğiniz satırların başına ve sonuna koyun. Sonra Assemble\'a basın.'],
    },
    {
      teaches: null, kind: 'last', at: 'line2', text: 0, prog: 0, ic: null,
      say: ['To go through those lines one by one again, delete the marks and press Assemble.',
        'O satırları yeniden tek tek geçmek için işaretleri silip Assemble\'a basın.'],
    },
  ],
}, {
  id: 'interrupts',
  title: ['Interrupts', 'Kesmeler'],
  key: null, file: null,
  drawn: true,
  steps: [
    {
      teaches: 'something comes in between', pic: 'l-int-phone', at: null,
      say: ['You are reading a book, and the phone rings. What do you do with the book?',
        'Kitap okuyorsunuz, telefon çalıyor. Kitabı ne yaparsınız?'],
    },
    {
      teaches: 'mark and come back', kind: 'send', pic: 'l-int-back', at: null, btn: ['Answer', 'Cevap ver'],
      say: ['Now press Answer and watch.',
        'Şimdi Cevap ver\'e basıp izleyin.'],
      then: ['You marked your place, answered, and came back to the mark. The book did not change.',
        'Yerinizi işaretlediniz, telefonu açtınız, işarete döndünüz. Kitap değişmedi.'],
    },
    {
      teaches: 'interrupt', pic: 'l-int-stop', at: null,
      say: ['The processor does the same. The program stops, another part runs, and the program goes on. This is an **interrupt**.',
        'İşlemci de aynısını yapar. Program durur, başka bir parça çalışır, program sürer. Buna kesme, yani **interrupt** denir.'],
    },
    {
      teaches: 'IRET', pic: 'l-int-flow', at: null,
      say: ['The part that runs is the **handler**. It ends with **IRET**, which goes back to the mark.',
        'Araya giren parçanın adı **handler**. Sonunda **IRET** durur, işarete geri döner.'],
    },
    {
      teaches: 'not a CALL', pic: 'l-int-call', at: null,
      say: ['It is like CALL and RET. But a CALL is a line of your program, and an interrupt can come between any two lines.',
        'CALL ve RET\'e benzer. Ama CALL programınızın bir satırıdır, kesme ise herhangi iki satırın arasına gelebilir.'],
    },
    {
      teaches: 'timer', kind: 'send', pic: 'l-int-timer', at: null, btn: ['Start', 'Başlat'],
      say: ['Who calls the processor? A **timer**, for example: a counter that counts down. Press Start.',
        'İşlemciyi kim çağırır? Örneğin **timer**, yani geriye sayan bir sayaç. Başlat\'a basın.'],
      then: ['The timer counted down. At zero it sent the interrupt.',
        'Timer geriye saydı. Sıfıra inince kesmeyi gönderdi.'],
    },
    {
      teaches: 'STI', pic: 'l-int-sti', at: null,
      say: ['The interrupt of the timer comes in only if the program allows it. The instruction **STI** opens the door.',
        'Timer\'ın kesmesi ancak program izin verirse içeri girer. Kapıyı **STI** açar, o da bir instruction.'],
    },
    {
      teaches: 'INT', pic: 'l-int-num', at: null,
      say: ['A program can also start an interrupt itself: **INT** and the number of the interrupt.',
        'Program bir kesmeyi kendisi de başlatabilir: **INT** ve kesmenin numarası.'],
    },
    {
      teaches: 'the monitor call', pic: 'l-int-n', at: null,
      say: ['INT 28H asks the monitor for a job, such as writing a letter. Then your program goes on.',
        'INT 28H monitor\'dan bir iş ister, örneğin bir harf yazmasını. Sonra programınız sürer.'],
    },
    {
      teaches: 'vector table', pic: 'l-int-list', at: null,
      say: ['Each interrupt has a number. In a list, the **vector table**, the place of its handler is beside the number.',
        'Her kesmenin bir numarası vardır. **vector table** denen listede, numaranın yanında handler\'ının yeri yazar.'],
    },
    {
      teaches: 'CLI', pic: 'l-int-cli', at: null,
      say: ['**CLI** closes the door. The interrupt of the timer then waits at the door.',
        'Kapıyı **CLI** kapatır. O zaman timer\'ın kesmesi kapıda bekler.'],
    },
    {
      teaches: 'why the door is closed', pic: 'l-int-list', at: null,
      say: ['The program writes the place of its handler into the list itself. The two halves are written one by one, so it closes the door first.',
        'Handler\'ın yerini listeye program kendisi yazar. İki yarısı ayrı yazılır, arada kullanılmasın diye önce kapıyı kapatır.'],
    },
    {
      teaches: 'stepping at an interrupt', pic: 'l-int-step', at: null,
      say: ['When an interrupt comes, Step goes into the handler and stops at its first line. Step over passes the whole handler in one step.',
        'Kesme gelince Step handler\'a girer, ilk satırında durur. Step over bütün handler\'ı tek adımda geçer.'],
    },
    {
      teaches: 'one step for the monitor', pic: 'l-int-n', at: null,
      say: ['With INT 28H, Step does not go in. The job of the monitor is done in one step.',
        'INT 28H\'de Step içeri girmez. Monitor\'ün işi tek adımda biter.'],
    },
    {
      teaches: 'a place with no code', kind: 'send', pic: 'l-int-empty', at: null, btn: ['Start', 'Başlat'], sees: 'ERROR',
      say: ['Here the list says 0080:0800, but there is no code there. The program on the board comes to INT 22H: press Start.',
        'Burada listede 0080:0800 yazıyor, ama orada kod yok. Karttaki program INT 22H\'ye geldi: Başlat\'a basın.'],
      then: ['You know this one: ERROR 30. It can also come when there is no code at the place in the list.',
        'Bunu biliyorsunuz: ERROR 30. Listedeki yerde kod yoksa da bu hata çıkabilir.'],
    },
    {
      teaches: null, kind: 'last', pic: 'l-int-three', at: null,
      say: ['An interrupt marks the place, the handler does the job, and IRET goes back to the mark.',
        'Kesme gelince yer işaretlenir, handler işi yapar, IRET işarete döner.'],
    },
  ],
}, {
  id: 'keys',
  title: ['Keys', 'Tuşlar'],
  key: 'Seventeenth lesson',
  file: 'seventeenth-lesson.asm',
  program: 'AGAIN:  MOV     AH,0EH\n        INT     28H\n        JMP     AGAIN\n',
  form: /^AGAIN: ?MOV AH ?, ?(?:0*EH|14)\nINT (?:28H|40)\nJMP AGAIN$/,
  bytes: /^180,14\n205,40\n235,250$/,
  steps: [
    {
      teaches: null, kind: 'open', at: 'program', text: 0, prog: 0, ic: [0, 0], look: 'line2',
      say: ['A program can also take a key that you press. Press Open it here.',
        'Program, bastığınız bir tuşu da alabilir. Buradaki Aç düğmesine basın.'],
      then: ['You know the middle line: INT 28H asks the monitor for a job.',
        'Ortadaki satırı biliyorsunuz: INT 28H monitor\'dan bir iş ister.'],
    },
    {
      teaches: 'AH', at: 'line1', text: 0, prog: 0, ic: [0, 0],
      say: ['**AH** is the left half of the AX box. The program writes there which job it wants.',
        '**AH**, AX kutusunun sol yarısı. Program hangi işi istediğini oraya yazar.'],
    },
    {
      teaches: 'the 0 in front', at: 'line1', text: 0, prog: 0, ic: [0, 0],
      say: ['The number there is 0EH. A hex number that begins with a letter takes a 0 in front: 0AH is a number, AH is the box.',
        'Oradaki sayı 0EH. Harfle başlayan hex sayının önüne 0 konur: 0AH bir sayıdır, AH ise kutunun adı.'],
    },
    {
      teaches: 'the job of a key', at: 'line1', text: 0, prog: 0, ic: [0, 0],
      say: ['To the monitor, 0EH means: give me a key.',
        '0EH\'nin monitor için anlamı şu: bana bir tuş ver.'],
    },
    {
      teaches: 'no key', at: 'step', sees: 'FF', text: 0, prog: 0, ic: [0, 2], look: 'al',
      say: ['You have not pressed a key yet. Press **Step** two times.',
        'Henüz bir tuşa basmadınız. İki kez **Step**\'e basın.'],
      then: ['The answer came to AL: FF. It means that there is no key.',
        'Cevap AL\'ye geldi: FF. Bu, tuş yok demektir.'],
    },
    {
      teaches: 'the keypad', kind: 'keypad', at: 'keypad', text: 0, prog: 0, ic: [2, 2], look: 'keypad',
      say: ['Click **Keypad**, lower in the panel.',
        'Panelin aşağısındaki **Keypad**\'e tıklayın.'],
      then: ['These are keys, like the ones on the board.',
        'Bunlar tuşlar, karttakiler gibi.'],
    },
    {
      teaches: 'a key waits', kind: 'key', key: 0x35, at: 'key5', text: 0, prog: 0, ic: [2, 2], look: 'queue',
      say: ['Press the key **5** there.',
        'Oradaki **5** tuşuna basın.'],
      then: ['Beside Queue there is 35 now, the code of the key. It waits there until the program asks for it.',
        'Queue\'nun yanında şimdi 35 var, tuşun kodu bu. Program isteyene kadar orada bekler.'],
    },
    {
      teaches: 'the code of a key', at: 'queue', text: 0, prog: 0, ic: [2, 2],
      say: ['Why 35 and not 5? Each key has a code, and it is in hex. The key 0 is 30H, the key 1 is 31H, the key 5 is 35H.',
        'Neden 5 değil de 35? Her tuşun hex bir kodu vardır. 0 tuşu 30H, 1 tuşu 31H, 5 tuşu 35H\'dir.'],
    },
    {
      teaches: 'the program takes the key', key: 0x35, at: 'step', text: 0, prog: 0, ic: [2, 5], look: 'al',
      say: ['Press **Step** three times: JMP, MOV, INT.',
        'Üç kez **Step**\'e basın: JMP, MOV, INT.'],
      then: ['The program asked again, and this time there was a key. AL is 35, and nothing waits any more.',
        'Program yeniden istedi, bu kez tuş vardı. AL 35 oldu, artık bekleyen tuş yok.'],
    },
    {
      teaches: 'the codes of the board', at: 'keypad', text: 0, prog: 0, ic: [5, 5],
      say: ['These are the codes in the simulator. The codes of the keys on the board have not been tried yet.',
        'Bunlar simülatördeki kodlar. Karttaki tuşların hangi kodu verdiği henüz denenmedi.'],
    },
    {
      teaches: 'the job of the end', at: 'line1', text: 0, prog: 0, ic: [5, 5],
      say: ['Other numbers in AH are other jobs. 04H, for example, ends the program and goes back to the monitor.',
        'AH\'deki başka sayılar başka işlerdir. Örneğin 04H programı bitirir, monitor\'e döner.'],
    },
    {
      teaches: null, kind: 'last', pic: 'l-key', at: null, text: 0, prog: 0, ic: null,
      say: ['The way of a key: you press, the code waits, the program asks, and the code comes to AL.',
        'Bir tuşun yolu: siz basarsınız, kod bekler, program ister, kod AL\'ye gelir.'],
    },
  ],
}];

// The lesson to open when none is chosen: the first one not finished yet, and the
// first of all when all are.
function lessonAhead(done) { return LESSONS.find(l => !done.includes(l.id)) || LESSONS[0]; }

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

// The same for a lesson about files: s says whether the folder is open, whether the
// example or the student's copy of it is in front, whether there is a copy at all, and
// whether the one in front is downloaded as it is.
function lessonFilesNow(steps, at, done, s) {
  let step = steps[at], read = !step.then;
  if (done && !read) return { at, done, away: false, fix: null };
  if (step.front === 'copy' && !s.copied) return { at: steps.findIndex(x => x.kind === 'copy'), done: false, away: false, fix: null };
  if (step.front === 'copy' ? !s.copy : step.front && !s.example && !s.copy) return { at, done: false, away: true, fix: null };
  let did = { folder: s.folder, example: s.example, copy: s.copy, download: s.copy && s.saved };
  return { at, done: step.kind in did ? did[step.kind] : true, away: false, fix: null };
}

// Whether the page still shows what a step the student looks back at says. The step is
// not done again: Previous only brings its sentence and its drawing.
function lessonStill(lesson, at, s) {
  let step = lesson.steps[at];
  if (step.kind !== 'start' && step.prog !== undefined && s.prog !== step.prog) return false;   // assembled again since
  return lessonNow(lesson, at, false, s).done;
}

// Where the lesson is now, from where it was and the page's state s: at, the step;
// done, whether Next can be pressed; away, the lesson's program is not in front;
// fix, what to press first when the simulator is not where the step starts. A step
// that was done stays done, so its sentence can be read while the student tries
// other buttons; one that is only read is not, as its sentence is about the state.
function lessonNow(lesson, at, done, s) {
  let steps = lesson.steps, step = steps[at], read = !step.then;
  if (lesson.files) return lessonFilesNow(steps, at, done, s);
  if (lesson.drawn) return { at, done: done || step.kind !== 'send' || s.sent, away: false, fix: null };
  let ready = s.onFile && s.text === step.text && s.prog === step.prog && !s.running;
  if (step.kind === 'start') return { at, done: true, away: false, fix: null };   // only a picture: true whatever the program does
  if (step.kind === 'last') return { at, done: true, away: false, fix: null };   // the goodbye: true whatever the student does now
  if (step.kind === 'open') return { at, done: done || (ready && s.ic === 0), away: false, fix: null };
  if (!s.onFile) return { at, done: done && !read, away: true, fix: null };
  if (done && !read) return { at, done, away: false, fix: null };
  let edit = steps.findLastIndex((x, i) => i < at && x.kind === 'edit');   // the change this step stands on
  if (step.kind === 'edit') return { at, done: s.text === step.text, away: false, fix: null };
  if (s.text !== step.text) return edit >= 0 ? { at: edit, done: false, away: false, fix: null } : { at, done: false, away: true, fix: null };
  // The text with the mistake is never in the processor: it keeps the program before.
  if (step.kind === 'error') return { at, done: s.error, away: false, fix: null };
  if (step.err) {
    return { at, done: s.checks && s.marked && (read || s.problems), away: false, fix: s.checks ? null : 'checks' };
  }
  if (step.kind === 'speed') return { at, done: s.spd === step.hz, away: false, fix: null };
  if (s.running && s.prog === step.prog && step.ic === null) return { at, done: step.kind === 'run', away: false, fix: null };
  if (s.running) return { at, done: false, away: false, fix: 'pause' };
  if (s.prog !== step.prog) return { at, done: false, away: false, fix: step.kind === 'load' ? null : 'assemble' };
  if (step.kind === 'load') return { at, done: s.assembled, away: false, fix: null };
  if (step.ic === null) return { at, done: step.kind === 'pause' || (step.kind === 'reset' && s.ic === 0), away: false, fix: null };
  let [from, to] = step.ic;
  let fix = s.ic < Math.min(from, to) ? 'step' : s.ic > Math.max(from, to) ? 'back' : null;
  if (step.kind === 'fwd' && s.ic === from && !s.fwd) fix = 'step';   // nothing to do again: Step gives the same
  if (step.kind === 'key' && s.ic === to && s.key !== undefined && s.key !== step.key) fix = 'clear';   // another key is in front of it
  // The program asked and got no key, or another: the key again, from where it is pressed.
  if (step.key && step.kind !== 'key' && s.ic === to && s.al !== step.key) return { at: steps.findIndex(x => x.kind === 'key'), done: false, away: false, fix: 'back' };
  let reached = s.ic === to && (!step.did || s.did === step.did) && (step.kind !== 'memory' || s.memory) &&
    (step.kind !== 'keypad' || s.keypad) && (step.kind !== 'key' || s.key === step.key);
  if (step.did && !reached && s.ic > from) fix = 'back';   // the same lines by Step: not what this step shows
  return { at, done: reached, away: false, fix };
}
