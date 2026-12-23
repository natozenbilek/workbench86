// Lessons UI: the strip under the header and the ring around the next control
//
// The strip (#lesson, index.html) is part of the page's column, so it covers
// nothing. It changes nothing in the simulator: it looks at the page's state ten
// times a second while a lesson is open, and says the next thing when the student
// has done this one. Texts and rules: app/lessons/data.js.

const LESSON_LANG_KEY = 'workbench86_howto_lang';   // the How to use page's own key: one choice for both
let lesson286 = null;   // { lesson, at, done, tab }: tab is the lesson's file as last seen, the example or its copy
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
  other: ['Another program is in the simulator. Press **Assemble** to load this one.', 'Simülatörde başka bir program var. Bunu yüklemek için **Assemble**\'a basın.'],
  hidden: ['The marked button in the header shows that part of the page.', 'Sayfanın o bölümünü başlıktaki işaretli düğme gösterir.'],
};

// The page's state, as the steps read it.
function lessonState() {
  let text = ed.value, first = asmLines[0];
  return {
    onFile: activeTabKey != null && text.startsWith('; ' + lesson286.lesson.file),
    edited: /^\s*MOV\s+AL\s*,\s*90H\b/im.test(text),
    first: first && first.bytes[0] === 0xB0 ? first.bytes[1] : -1,   // MOV AL,n
    ic, al: getAL(), halt: !!halt, fwd: stepFuture.length,
  };
}

// The places a ring can mark: an element, or a box { el, left, right } of a line.
const lessonShown = e => !!e && e.getClientRects().length > 0;
function lessonReg(name) {
  return [...document.querySelectorAll('#rgGP .rc')].find(c => c.firstChild.textContent === name);
}
const LESSON_PLACES = {
  file: l => {
    let row = fbFileRow(l.file, true);
    return lessonShown(row) ? row : document.querySelector('#fbTree .fb-folder[data-folder="' + l.folder + '"] > .fb-folder-hd');
  },
  step: () => document.getElementById('stepBtn'),
  back: () => document.getElementById('stepBackBtn'),
  run: () => document.getElementById('runBtn'),
  assemble: () => document.getElementById('asmBtn'),
  ax: () => lessonReg('AX'),
  status: () => document.querySelector('.status-bar .sb-left'),
  line6: () => lns.querySelector('[data-line="6"]'),
};
// The element to mark, or the header's button that shows its hidden panel.
function lessonPlace(name) {
  let el = LESSON_PLACES[name](lesson286.lesson);
  if (lessonShown(el)) return { el };
  let mn = document.querySelector('.mn'), files = name === 'file';
  let btn = mn.classList.contains(files ? 'lp-hidden' : 'rp-hidden') && document.getElementById(files ? 'filesBtn' : 'debugBtn');
  return btn && name !== 'line6' && name !== 'status' ? { el: btn, hidden: true } : { el: null };
}

function lessonStart(id) {
  let l = LESSONS.find(x => x.id === id) || LESSONS[0];
  lesson286 = { lesson: l, at: 0, done: false, tab: l.file };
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
// The strip's button: Next, Open it when another file is in front, or the end.
function lessonGo() {
  let L = lesson286;
  if (L.away) {
    // The copy in front, with its first line gone, is no longer the lesson's program: the example again.
    if (L.tab !== activeTabKey && openTabs.some(x => x.key === L.tab)) switchTab(L.tab); else loadExByKey(L.lesson.file);
  } else if (L.at === L.lesson.steps.length - 1) { lessonClose(); return; }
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
  let s = lessonState(), was = L.at, now = lessonNow(L.lesson, L.at, L.done, s);
  L.at = now.at; L.done = now.done; L.away = now.away;
  if (s.onFile) L.tab = activeTabKey;
  let step = L.lesson.steps[L.at], tr = lessonLang() === 'tr' ? 1 : 0, last = L.at === L.lesson.steps.length - 1;
  let locked = simLocked() && !L.done, other = !L.done && step.runs !== undefined && s.first !== step.runs;
  let place = L.away || locked ? { el: null } : lessonPlace(L.done ? step.look : other ? 'assemble' : step.at);
  let text = locked ? LESSON_WORDS.locked[tr] : L.away ? LESSON_WORDS.away[tr] : L.done ? step.then[tr] : other ? LESSON_WORDS.other[tr]
    : step.stray && step.stray[0](s) ? step.stray[1][tr] : step.say[tr];
  if (place.hidden) text += ' ' + LESSON_WORDS.hidden[tr];
  let btn = L.away && !locked ? LESSON_WORDS.open[tr] : L.done ? LESSON_WORDS[last ? 'end' : 'next'][tr] : '';
  let sig = [L.at, L.done, tr, text, btn].join('|');
  if (sig !== lessonDrawn286) {
    lessonDrawn286 = sig;
    let box = document.getElementById('lesson'), go = document.getElementById('lessonGo');
    box.lang = tr ? 'tr' : 'en';
    box.classList.toggle('done', L.done && !L.away);
    document.getElementById('lessonTitle').textContent = L.lesson.title[tr];
    document.getElementById('lessonAt').textContent = (L.at + 1) + ' / ' + L.lesson.steps.length;
    lessonText(document.getElementById('lessonSay'), text);
    if (!btn && document.activeElement === go) box.focus();
    go.hidden = !btn; go.textContent = btn;
    document.getElementById('lessonLangBtn').textContent = tr ? 'EN' : 'TR';
    document.getElementById('lessonLangBtn').setAttribute('aria-label', tr ? 'Read the lesson in English' : 'Dersi Türkçe oku');
    document.getElementById('lessonX').setAttribute('aria-label', LESSON_WORDS.close[tr]);
  }
  lessonRing(place.el, L.at + (L.done ? 'd' : '') + (other ? 'o' : '') + (place.hidden ? 'h' : ''));
}

// The ring lies over the page and takes no click. It is drawn from where the
// element is now, as a Step draws the registers and the line numbers anew.
function lessonRing(el, key) {
  let ring = document.getElementById('lessonRing');
  if (!el || document.querySelector('.exp-ov:not([hidden]), .guide-ov:not([hidden]), .cmd-palette:not([hidden])')) { ring.hidden = true; return; }
  let place = el.id === 'lns' || el.parentElement === lns ? 'line' : '';
  if (key !== lessonSeen286) {   // a new place: into view once, then the student scrolls freely
    lessonSeen286 = key;
    if (place) scrollToLine(+el.dataset.line);
    let r = el.getBoundingClientRect(), top = document.getElementById('lesson').getBoundingClientRect().bottom;
    if (r.top < top || r.bottom > innerHeight || lessonHides(el, r)) el.scrollIntoView({ block: 'center' });
  }
  let r = el.getBoundingClientRect(), right = r.right;
  if (place) right = document.querySelector('.ed-wrap').getBoundingClientRect().right;
  ring.hidden = lessonHides(el, r);
  ring.style.left = r.left - 2 + 'px';
  ring.style.top = r.top - 2 + 'px';
  ring.style.width = right - r.left + 4 + 'px';
  ring.style.height = r.height + 4 + 'px';
}
// Whether the element is scrolled out of a box that holds it.
function lessonHides(el, r) {
  let y = r.top + r.height / 2;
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
