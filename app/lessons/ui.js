// Lessons UI: the strip under the header and the ring around the next control
//
// The strip (#lesson, index.html) is part of the page's column, so it covers
// nothing. It changes nothing in the simulator: it looks at the page's state ten
// times a second while a lesson is open, and says the next thing when the student
// has done this one. Texts and rules: app/lessons/data.js.

const LESSON_LANG_KEY = 'workbench86_howto_lang';   // the How to use page's own key: one choice for both
let lesson286 = null;   // { lesson, at, done, away }
let lessonTimer286 = 0, lessonDrawn286 = '', lessonSeen286 = '';

function lessonLang() {
  try { return localStorage.getItem(LESSON_LANG_KEY) === 'tr' ? 'tr' : 'en'; } catch (_) { return lessonLang.kept || 'en'; }
}
function lessonLangToggle() {
  lessonLang.kept = lessonLang() === 'tr' ? 'en' : 'tr';
  try { localStorage.setItem(LESSON_LANG_KEY, lessonLang.kept); } catch (_) {}
  lessonLook();
}
const LESSON_WORDS = {
  next: ['Next', 'Sonraki'], open: ['Open it', 'Aç'], end: ['End the lesson', 'Dersi bitir'], close: ['Close the lesson', 'Dersi kapat'],
  away: ['The lesson goes on in its own program. Open it to continue.', 'Ders kendi programında sürüyor. Devam etmek için onu açın.'],
  locked: ['A board is connected, so the simulator is paused. Press **Disconnect** or **Simulate anyway** to go on with the lesson.',
    'Kart bağlı olduğu için simülatör duruyor. Derse devam etmek için **Disconnect** ya da **Simulate anyway**\'e basın.'],
  hidden: ['The marked button in the header shows that part of the page.', 'Sayfanın o bölümünü başlıktaki işaretli düğme gösterir.'],
};
// Before the step can go on: the button to press, and why.
const LESSON_FIXES = {
  pause: ['run', ['The program is running by itself. Press **Pause**.', 'Program kendiliğinden çalışıyor. **Pause**\'a basın.']],
  assemble: ['assemble', ['The processor has another program. Press **Assemble**.', 'İşlemcide başka bir program var. **Assemble**\'a basın.']],
  back: ['back', ['The program is ahead of the lesson. Press **← Back**.', 'Program dersin ilerisinde. **← Back**\'e basın.']],
  step: ['step', ['The program is behind the lesson. Press **Step**.', 'Program dersin gerisinde. **Step**\'e basın.']],
};

// The page's state, as lessonNow reads it. The first edit of the lesson's file makes
// a copy in My files (copyOnEdit, app/files/save.js), and the lesson goes on in it.
function lessonState() {
  let l = lesson286.lesson, copy = l.file.replace('.', '(-\\d+)?\\.');
  return {
    onFile: activeTabKey === l.key || new RegExp('^' + copy + '$').test(activeTabKey),
    text: lessonNumber(ed.value),
    prog: asmLines.length === 2 && asmLines[0].bytes.join() === '176,5' && asmLines[1].bytes[0] === 4 ? asmLines[1].bytes[1] : NaN,   // B0 05, 04 n
    ic, running: !!running,
  };
}

// The places a ring can mark.
const lessonShown = e => !!e && e.getClientRects().length > 0;
const LESSON_PLACES = {
  step: () => document.getElementById('stepBtn'),
  back: () => document.getElementById('stepBackBtn'),
  run: () => document.getElementById('runBtn'),
  assemble: () => document.getElementById('asmBtn'),
  al: () => document.querySelector('#rgGP .rv-split'),   // the AX card is the first: AH:AL
  line1: () => lns.querySelector('[data-line="1"]'),
  line2: () => lns.querySelector('[data-line="2"]'),
};
// The element to mark, or the header's button that shows its hidden panel.
function lessonPlace(name) {
  if (!name) return { el: null };
  let el = LESSON_PLACES[name]();
  if (lessonShown(el)) return { el };
  let hidden = !name.startsWith('line') && document.querySelector('.mn').classList.contains('rp-hidden');
  return hidden ? { el: document.getElementById('debugBtn'), hidden } : { el: null };
}
// Where it is on the screen: of AL the second number of AH:AL, of a line its whole width.
function lessonBox(el) {
  let r = el.getBoundingClientRect(), right = r.right, left = r.left;
  if (el.classList.contains('rv-split')) {
    let half = document.createRange();
    half.setStart(el.firstChild, 3); half.setEnd(el.firstChild, 5);
    r = half.getBoundingClientRect(); left = r.left - 2; right = r.right + 2;
  } else if (el.parentElement === lns) right = document.querySelector('.ed-wrap').getBoundingClientRect().right;
  return { left, right, top: r.top, bottom: r.bottom };
}

function lessonStart(id) {
  let l = LESSONS.find(x => x.id === id) || LESSONS[0];
  lesson286 = { lesson: l, at: 0, done: false, away: false };
  // Its program is an example like the others, in the Explorer from here on.
  if (EX[l.key] === undefined) {
    EX[l.key] = l.program;
    EX_META[l.key] = { file: l.file, category: 'demos' };
    buildExDropdown();
  }
  lessonDrawn286 = lessonSeen286 = '';
  document.getElementById('lesson').hidden = false;
  if (!lessonTimer286) lessonTimer286 = setInterval(lessonLook, 100);
  lessonLook();
  document.getElementById('lesson').focus();
}
function lessonClose() {
  clearInterval(lessonTimer286);
  lessonTimer286 = 0; lesson286 = null;
  document.getElementById('lesson').hidden = true;
  document.getElementById('lessonRing').hidden = true;
  let to = [document.querySelector('#edWelcome:not([hidden]) .ew-action'), ed].find(lessonShown);
  if (to) to.focus({ preventScroll: true });
}
// The lesson's program, as it was: from the start, or the student's changed copy when
// the lesson is past the change.
function lessonOpen() {
  let L = lesson286, l = L.lesson, changed = L.lesson.steps[L.at].text !== lessonNumber(l.program);
  let copy = changed && openTabs.find(t => t.key !== l.key && t.key !== activeTabKey && lessonNumber(t.content) === L.lesson.steps[L.at].text);
  if (copy) { switchTab(copy.key); return; }
  syncActiveTab();   // before the text below, or it would be written over
  let tab = openTabs.find(t => t.key === l.key);
  if (tab) { tab.content = l.program; tab.dirty = false; if (activeTabKey === l.key) ed.value = l.program; }
  loadExByKey(l.key);
}
// The strip's button: open the program, Next, or the end.
function lessonGo() {
  let L = lesson286;
  if (L.away || !L.done) lessonOpen();
  else if (L.at === L.lesson.steps.length - 1) { lessonClose(); return; }
  else { L.at++; L.done = false; }
  lessonLook();
  document.getElementById('lesson').focus();   // the button may be gone now
}

function lessonText(el, text) {
  el.textContent = '';
  text.split('**').forEach((part, i) => {
    if (i % 2) { let b = document.createElement('b'); b.textContent = part; el.appendChild(b); }
    else if (part) el.appendChild(document.createTextNode(part));
  });
}
function lessonLook() {
  let L = lesson286;
  if (!L) return;
  let s = lessonState(), now = lessonNow(L.lesson, L.at, L.done, s);
  L.at = now.at; L.done = now.done; L.away = now.away;
  let step = L.lesson.steps[L.at], tr = lessonLang() === 'tr' ? 1 : 0, last = L.at === L.lesson.steps.length - 1;
  let read = !step.then, told = L.done && !read, locked = simLocked() && !L.done, fix = LESSON_FIXES[now.fix];
  let text = locked ? LESSON_WORDS.locked[tr] : L.away ? LESSON_WORDS.away[tr] : told ? step.then[tr] : fix ? fix[1][tr]
    : step.stray && s.text !== lessonNumber(L.lesson.program) ? step.stray[tr] : step.say[tr];
  let open = step.kind === 'open' && !L.done;
  let place = L.away || locked || open ? { el: null } : lessonPlace(told ? step.look : fix ? fix[0] : step.at);
  if (place.hidden) text += ' ' + LESSON_WORDS.hidden[tr];
  let btn = locked ? '' : L.away || open ? LESSON_WORDS.open[tr] : L.done ? LESSON_WORDS[last ? 'end' : 'next'][tr] : '';
  let sig = [L.at, L.done, tr, text, btn].join('|');
  if (sig !== lessonDrawn286) {
    lessonDrawn286 = sig;
    let box = document.getElementById('lesson'), go = document.getElementById('lessonGo');
    box.lang = tr ? 'tr' : 'en';
    box.classList.toggle('done', told && !L.away);
    document.getElementById('lessonTitle').textContent = L.lesson.title[tr];
    document.getElementById('lessonAt').textContent = (L.at + 1) + ' / ' + L.lesson.steps.length;
    lessonText(document.getElementById('lessonSay'), text);
    if (!btn && document.activeElement === go) box.focus();
    go.hidden = !btn; go.textContent = btn;
    document.getElementById('lessonLangBtn').textContent = tr ? 'EN' : 'TR';
    document.getElementById('lessonLangBtn').setAttribute('aria-label', tr ? 'Read the lesson in English' : 'Dersi Türkçe oku');
    document.getElementById('lessonX').setAttribute('aria-label', LESSON_WORDS.close[tr]);
  }
  lessonRing(place.el, [L.at, told, now.fix, !!place.hidden].join());
}

// The ring lies over the page and takes no click. It is drawn from where the
// element is now, as a Step draws the registers and the line numbers anew.
function lessonRing(el, key) {
  let ring = document.getElementById('lessonRing');
  if (!el || document.querySelector('.exp-ov:not([hidden]), .guide-ov:not([hidden]), .cmd-palette:not([hidden])')) { ring.hidden = true; return; }
  if (key !== lessonSeen286) {   // a new place: into view once, then the student scrolls freely
    lessonSeen286 = key;
    if (el.parentElement === lns) scrollToLine(+el.dataset.line);
    let r = el.getBoundingClientRect(), top = document.getElementById('lesson').getBoundingClientRect().bottom;
    if (r.top < top || r.bottom > innerHeight || lessonHides(el, r)) el.scrollIntoView({ block: 'center' });
  }
  let b = lessonBox(el);
  ring.hidden = lessonHides(el, b);
  ring.style.left = b.left - 2 + 'px';
  ring.style.top = b.top - 2 + 'px';
  ring.style.width = b.right - b.left + 4 + 'px';
  ring.style.height = b.bottom - b.top + 4 + 'px';
}
// Whether the element is scrolled out of a box that holds it.
function lessonHides(el, r) {
  let y = (r.top + r.bottom) / 2;
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    if (getComputedStyle(p).overflowY === 'visible') continue;
    let b = p.getBoundingClientRect();
    if (y < b.top || y > b.bottom) return true;
  }
  return y < 0 || y > innerHeight;
}

// A key pressed on the strip is not for the board (core/io/state.js queues the
// keys pressed outside the editor); shortcuts and function keys go through.
['keydown', 'keypress'].forEach(t => document.getElementById('lesson').addEventListener(t, function (e) {
  if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'Enter' || e.key.length === 1)) e.stopPropagation();
}));
['scroll', 'resize'].forEach(t => addEventListener(t, () => { if (lesson286) lessonLook(); }, true));
