// Lessons UI: the ring around the next control and the balloon beside it
//
// The balloon (#lesson, index.html) stands beside the ring, clear of the program
// and of AL; on a narrow screen it is a strip under the header. The rest of the
// page is dimmed. Nothing here changes the simulator: it looks at the page's state
// ten times a second while a lesson is open, and says the next thing when the
// student has done this one. Texts and rules: app/lessons/data.js.

const LESSON_LANG_KEY = 'workbench86_howto_lang';   // the How to use page's own key: one choice for both
let lesson286 = null;   // { lesson, at, done, away }
let lessonTimer286 = 0, lessonDrawn286 = '', lessonSeen286 = '', lessonIc286 = null;   // [instructions run, line of the next one], at the last look

function lessonLang() {
  try { return localStorage.getItem(LESSON_LANG_KEY) === 'tr' ? 'tr' : 'en'; } catch (_) { return lessonLang.kept || 'en'; }
}
function lessonLangToggle() {
  lessonLang.kept = lessonLang() === 'tr' ? 'en' : 'tr';
  try { localStorage.setItem(LESSON_LANG_KEY, lessonLang.kept); } catch (_) {}
  lessonLook();
}

// The lessons whose last step was reached, kept in this browser. The list marks them,
// and Lessons and the welcome screen open the one after.
const LESSON_DONE_KEY = 'workbench86_lessons_done';
function lessonsDone() {
  let kept = lessonsDone.kept || '';
  try { kept = localStorage.getItem(LESSON_DONE_KEY) || kept; } catch (_) {}
  return kept.split(',').filter(id => LESSONS.some(l => l.id === id));
}
function lessonMark(id) {
  let done = lessonsDone();
  if (done.includes(id)) return;
  lessonsDone.kept = done.concat(id).join();
  try { localStorage.setItem(LESSON_DONE_KEY, lessonsDone.kept); } catch (_) {}
  lessonWelcome();
}
// The welcome screen's button, in the page's own language.
function lessonWelcome() {
  let done = lessonsDone(), to = document.getElementById('lessonFirst');
  if (done.length) to.textContent = done.length < LESSONS.length ? 'Next lesson: ' + lessonAhead(done).title[0] : 'Lessons: open one again';
}
const LESSON_WORDS = {
  next: ['Next', 'Sonraki'], prev: ['Previous', 'Önceki'], open: ['Open it', 'Aç'], send: ['Send', 'Gönder'], more: ['Next lesson', 'Sonraki ders'], end: ['End the lesson', 'Dersi bitir'], pick: ['Choose a lesson', 'Ders seçin'], close: ['Close the lesson', 'Dersi kapat'], slides: ['Slides', 'Slaytlar'],
  mine: ['Your text', 'Metniniz'], theirs: ['In the processor', 'İşlemcide'],
  away: ['The lesson goes on in its own program. Open it to continue.', 'Ders kendi programında sürüyor. Devam etmek için onu açın.'],
  locked: ['A board is connected, so the simulator is paused. Press **Disconnect** or **Simulate anyway** to go on with the lesson.',
    'Kart bağlı olduğu için simülatör duruyor. Derse devam etmek için **Disconnect** ya da **Simulate anyway**\'e basın.'],
  past: ['You are past this step, so the page may look different now.', 'Bu adımı geçtiniz, sayfa şimdi farklı görünebilir.'],
  hidden: ['The marked button in the header shows that part of the page.', 'Sayfanın o bölümünü başlıktaki işaretli düğme gösterir.'],
};
// Before the step can go on: the button to press, and why.
const LESSON_FIXES = {
  pause: ['run', ['The program is running by itself. Press **Pause**.', 'Program kendiliğinden çalışıyor. **Pause**\'a basın.']],
  assemble: ['assemble', ['The processor has another program. Press **Assemble**.', 'İşlemcide başka bir program var. **Assemble**\'a basın.']],
  back: ['back', ['The program is ahead of the lesson. Press **← Back**.', 'Program dersin ilerisinde. **← Back**\'e basın.']],
  clear: ['clear', ['Another key waits in front of it. Press **Clear**, below the keys.', 'Önünde başka bir tuş bekliyor. Tuşların altındaki **Clear**\'a basın.']],
  checks: ['settings', ['The page does not check while you type. Turn on Check while typing in **Settings**.', 'Sayfa siz yazarken denetlemiyor. **Settings**\'te Check while typing\'i açın.']],
  step: ['step', ['The program is behind the lesson. Press **Step**.', 'Program dersin gerisinde. **Step**\'e basın.']],
};

// The state of a lesson about files, as lessonFilesNow reads it. The copy the first edit
// makes has the example's file name, or -2, -3 when the student has one of that name.
function lessonFiles() {
  let l = lesson286.lesson, copy = lessonCopy(), tab = openTabs.find(t => t.key === activeTabKey);
  let items = document.querySelector(`#fbTree .fb-folder[data-folder="${l.files}"] > .fb-folder-items`);
  return {
    folder: !!items && !items.classList.contains('collapsed'), example: activeTabKey === l.key,
    copy: !!tab && tab === copy, copied: !!copy, saved: !!tab && !tab.dirty,
  };
}
// The student's copy among the open tabs: the one in front, or the newest.
function lessonCopy() {
  let name = new RegExp('^' + lesson286.lesson.file.replace('.', '(-\\d+)?\\.') + '$');
  let all = openTabs.filter(t => name.test(t.key));
  return all.find(t => t.key === activeTabKey) || all[all.length - 1];
}

// The page's state, as lessonNow reads it. The first edit of the lesson's file makes
// a copy in My files (copyOnEdit, app/files/save.js), and the lesson goes on in it.
function lessonState() {
  if (lesson286.lesson.files) return lessonFiles();
  if (lesson286.lesson.drawn) return { sent: lesson286.sent === lesson286.at };
  let l = lesson286.lesson, copy = l.file.replace('.', '(-\\d+)?\\.');
  return {
    onFile: activeTabKey === l.key || new RegExp('^' + copy + '$').test(activeTabKey),
    text: lessonNumber(ed.value, l), prog: lessonLoaded(asmLines, l),
    ic, running: !!running, spd, fwd: !document.getElementById('stepFwdBtn').disabled,
    memory: !!document.querySelector('#rpContent .cd[aria-label="Memory"]:not(.collapsed)'),
    keypad: !!document.querySelector('#rpContent .cd[aria-label="Keypad"]:not(.collapsed)'), key: keyQueue[0], al: getAL(),
    did: (/^(.+): [\d,]+ instruction/.exec(document.getElementById('diffBox').textContent) || [])[1],
    error: !document.getElementById('errorBanner').hidden, assembled: /^Assembled /.test(document.getElementById('log').textContent),
    checks: liveCheck, marked: !!document.querySelector('.hl-err'), problems: lessonShown(document.querySelector('#probList .prob-row')),
  };
}

// The places a ring can mark.
const lessonShown = e => !!e && e.getClientRects().length > 0;
// An item of the list beside Step, or the button that opens the list.
const lessonItem = id => [id, 'stepMoreBtn'].map(i => document.getElementById(i)).find(lessonShown);
const LESSON_PLACES = {
  step: () => document.getElementById('stepBtn'),
  back: () => document.getElementById('stepBackBtn'),
  fwd: () => document.getElementById('stepFwdBtn'),
  more: () => document.getElementById('stepMoreBtn'),
  list: () => document.getElementById('stepMenu'),
  over: () => lessonItem('stepOverBtn'),
  out: () => lessonItem('stepOutBtn'),
  backout: () => lessonItem('backOutBtn'),
  iteration: () => lessonItem('stepIterBtn'),
  run: () => document.getElementById('runBtn'),
  assemble: () => document.getElementById('asmBtn'),
  memory: () => document.querySelector('#rpContent .cd[aria-label="Memory"]'),
  keypad: () => document.querySelector('#rpContent .cd[aria-label="Keypad"]'),
  key5: () => [document.querySelector('#kpGrid [data-key="5"]'), LESSON_PLACES.keypad()].find(lessonShown),   // the card when it is closed
  queue: () => [document.querySelector('.kp-queue-row'), LESSON_PLACES.keypad()].find(lessonShown),
  clear: () => [document.getElementById('kpClear'), LESSON_PLACES.keypad()].find(lessonShown),
  cpu: () => document.querySelector('#rgGP'),
  al: () => document.querySelector('#rgGP .rv-split'),   // the AX card is the first: AH:AL
  current: () => document.querySelector('.cd-hero'),
  changes: () => document.getElementById('diffBox'),
  ip: () => document.querySelector('#rgCtl .rc'),   // the first of its cards
  reset: () => document.getElementById('simResetBtn'),
  speed: () => document.getElementById('spd'),
  program: () => lns,   // all its lines
  line1: () => lns.querySelector('[data-line="1"]'),
  line2: () => lns.querySelector('[data-line="2"]'),
  line3: () => lns.querySelector('[data-line="3"]'),
  line4: () => lns.querySelector('[data-line="4"]'),
  line5: () => lns.querySelector('[data-line="5"]'),
  line6: () => lns.querySelector('[data-line="6"]'),
  line7: () => lns.querySelector('[data-line="7"]'),
  editor: () => document.querySelector('.ed-wrap'),
  debug: () => document.getElementById('rp'),
  banner: () => document.getElementById('errorBanner'),
  errors: () => document.querySelector('.live-badge'),
  problems: () => document.getElementById('termPanel'),
  status: () => document.querySelector('.status-bar'),
  device: () => document.getElementById('serialBtn'),
  menu: () => document.querySelector('.hd-overflow-btn'),
  upload: () => document.getElementById('uploadBtn'),
  state: () => document.getElementById('st'),
  terminal: () => document.getElementById('termBtn'),
  settings: () => document.querySelector('.hd-settings'),
  files: () => document.querySelector('.lp'),
  folder: () => document.querySelector(`#fbTree .fb-folder[data-folder="${lesson286.lesson.files}"] > .fb-folder-hd`),
  example: () => [fbFileRow(lesson286.lesson.key, true), LESSON_PLACES.folder()].find(lessonShown),
  mine: () => [fbFileRow(activeTabKey, false), document.querySelector('#fbTree .fb-folder[data-folder="My files"] > .fb-folder-hd')].find(lessonShown),
  tab: () => document.querySelector('#tabBar .tab.active'),
  download: () => document.getElementById('fbDownloadBtn'),
  new: () => document.querySelectorAll('.fb-tool')[0],
  open: () => document.querySelectorAll('.fb-tool')[1],
};
// The element to mark, or the header's button that shows its hidden panel.
function lessonPlace(name) {
  if (!name) return { el: null };
  let el = LESSON_PLACES[name]();
  if (lessonShown(el)) return { el };
  let files = /^(files|folder|example|mine|download|new|open)$/.test(name), hidden = !/^(program|line|editor|tab|banner|errors|problems|status|settings|device|upload|menu|state|terminal)/.test(name) && document.querySelector('.mn').classList.contains(files ? 'lp-hidden' : 'rp-hidden');
  return hidden ? { el: document.getElementById(files ? 'filesBtn' : 'debugBtn'), hidden } : { el: null };
}
// The lines of the lesson's program.
const lessonLines = () => (lesson286.lesson.program || '').trim().split('\n').map((_, i) => 'line' + (i + 1));
// The number the editor shows on a line, undefined where it has none.
function lessonNumberAt(line) {
  let row = lns.querySelector(`[data-line="${line}"]`), r = row && row.getBoundingClientRect();
  return r && [...document.querySelectorAll('#edHL .hl-n')].find(n => { let b = n.getBoundingClientRect(), y = (b.top + b.bottom) / 2; return y > r.top && y < r.bottom; });
}
// Where it is on the screen: of AL the second number of AH:AL, of a line its text.
function lessonBox(el) {
  if (el === lns) {
    let all = lessonLines().map(n => lessonBox(LESSON_PLACES[n]() || lns.lastElementChild));
    return { left: all[0].left, right: Math.max(...all.map(b => b.right)), top: all[0].top, bottom: all[all.length - 1].bottom };
  }
  let r = el.getBoundingClientRect(), right = r.right, left = r.left;
  if (el.classList.contains('rv-split')) {
    let half = document.createRange();
    half.setStart(el.firstChild, 3); half.setEnd(el.firstChild, 5);
    r = half.getBoundingClientRect(); left = r.left - 2; right = r.right + 2;
  } else if (el.parentElement === lns) {
    let ends = [...document.querySelectorAll('#edHL span')].map(n => n.getBoundingClientRect()).filter(n => n.bottom > r.top + 4 && n.top < r.bottom - 4).map(n => n.right);
    right = ends.length ? Math.max(...ends) + 6 : document.querySelector('.ed-wrap').getBoundingClientRect().right;
  }
  return { left, right, top: r.top, bottom: r.bottom };
}

// The lesson the list of the first step or the last button gives, or the one ahead.
function lessonStart(id) {
  let l = LESSONS.find(x => x.id === id) || lessonAhead(lessonsDone());
  lesson286 = { lesson: l, at: 0, done: false, away: false, far: 0 };   // far: the step the student is on, at: the one shown
  // Its program is an example like the others, so the first edit copies it to My
  // files. The Explorer lists the examples of Object.keys(EX_META): not this one,
  // or the student would see two files of one name.
  if (l.program && EX[l.key] === undefined) {
    EX[l.key] = l.program;
    Object.defineProperty(EX_META, l.key, { value: { file: l.file, category: 'demos' } });
  }
  lessonDrawn286 = lessonSeen286 = ''; lessonIc286 = null;
  l.steps.forEach(s => { if (s.pic) lessonDrawing(s.pic, lessonLang()); });   // fetched now, there when their step comes
  document.getElementById('lesson').hidden = false;
  document.getElementById('lessonGo').disabled = document.getElementById('lessonPrev').disabled = false;   // a drawing of the lesson before may still be moving
  if (!lessonTimer286) lessonTimer286 = setInterval(lessonLook, 100);
  lessonLook();
  document.getElementById('lesson').focus();
}
function lessonClose() {
  clearInterval(lessonTimer286);
  lessonTimer286 = 0; lesson286 = null;
  document.getElementById('lesson').hidden = true;
  ['lessonRing', 'lessonDim', 'lessonArrow'].forEach(id => { document.getElementById(id).hidden = true; });
  let to = [document.querySelector('#edWelcome:not([hidden]) .ew-action'), ed].find(lessonShown);
  if (to) to.focus({ preventScroll: true });
}
// The lesson's program, as it was: from the start, or the student's changed copy when
// the lesson is past the change.
function lessonOpen() {
  let L = lesson286, l = L.lesson;
  if (l.files) { let own = L.lesson.steps[L.at].front === 'copy' && lessonCopy(); if (own) switchTab(own.key); else loadExByKey(l.key); return; }
  let changed = L.lesson.steps[L.at].text !== lessonNumber(l.program, l);
  let copy = changed && openTabs.find(t => t.key !== l.key && t.key !== activeTabKey && lessonNumber(t.content, l) === L.lesson.steps[L.at].text);
  if (copy) { switchTab(copy.key); return; }
  syncActiveTab();   // before the text below, or it would be written over
  let tab = openTabs.find(t => t.key === l.key);
  if (tab) { tab.content = l.program; tab.dirty = false; if (activeTabKey === l.key) ed.value = l.program; }
  loadExByKey(l.key);
}
// The balloon's button: open the program, Next, or the end.
function lessonGo() {
  let L = lesson286;
  if (!L.done && L.lesson.steps[L.at].kind === 'send') { lessonSend(); return; }
  if (L.away || !L.done) lessonOpen();
  else if (L.at === L.lesson.steps.length - 1) {
    let after = LESSONS[LESSONS.indexOf(L.lesson) + 1];
    if (after) lessonStart(after.id); else lessonClose();
    return;
  }
  else { L.at++; L.done = L.at === L.far && L.was; }
  lessonLook();
  document.getElementById('lesson').focus();   // the button may be gone now
}
// Previous: the step before, to read again. The program stays where it is, and Next comes
// back to the step the student is on. A drawing can be set moving again.
function lessonPrev() {
  let L = lesson286;
  if (!L.at || L.moving) return;
  L.at--; L.done = false;
  if (L.lesson.drawn) { L.far = L.at; L.sent = null; }
  lessonLook();
  document.getElementById('lesson').focus();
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
  let s = lessonState(), back = L.at < L.far, now = back ? { at: L.at, done: true, away: false, fix: null } : lessonNow(L.lesson, L.at, L.done, s);
  L.at = now.at; L.done = now.done; L.away = now.away;
  if (!back) { L.far = L.at; L.was = L.done; }
  if (L.at === L.lesson.steps.length - 1) lessonMark(L.lesson.id);
  let step = L.lesson.steps[L.at], tr = lessonLang() === 'tr' ? 1 : 0, last = L.at === L.lesson.steps.length - 1;
  let read = !step.then, told = L.done && !read, still = L.lesson.files || L.lesson.drawn, locked = simLocked() && !L.done && !still, fix = LESSON_FIXES[now.fix];
  let text = locked ? LESSON_WORDS.locked[tr] : L.away ? LESSON_WORDS.away[tr] : told ? step.then[tr] : fix ? fix[1][tr]
    : step.stray && s.text !== lessonNumber(L.lesson.program, L.lesson) ? step.stray[tr] : step.say[tr];
  let open = step.kind === 'open' && !L.done;
  let past = back && !lessonStill(L.lesson, L.at, s);
  if (past) text += ' ' + LESSON_WORDS.past[tr];
  let place = L.away || locked || open ? { el: null } : lessonPlace(told ? step.look : fix ? fix[0] : step.at);
  if (place.hidden) text += ' ' + LESSON_WORDS.hidden[tr];
  let btn = step.kind === 'send' && !L.done ? (step.btn || LESSON_WORDS.send)[tr] : locked ? '' : L.away || open ? LESSON_WORDS.open[tr] : L.done ? LESSON_WORDS[!last ? 'next' : LESSONS.indexOf(L.lesson) < LESSONS.length - 1 ? 'more' : 'end'][tr] : '';
  let pic = step.pic && !L.away && !locked && !fix ? step.pic : '';
  if (pic) place = { el: null };
  let pair = step.pair && !past && !L.away && !locked && s.prog === s.prog;   // not when another program is in the processor
  let sig = [L.at, L.done, tr, text, btn, pic, pair, s.text, s.prog].join('|');
  if (sig !== lessonDrawn286) {
    lessonDrawn286 = sig;
    let box = document.getElementById('lesson'), go = document.getElementById('lessonGo');
    box.lang = tr ? 'tr' : 'en';
    box.classList.toggle('done', told && !L.away);
    let title = document.getElementById('lessonTitle'), pick = document.getElementById('lessonPick');
    title.textContent = L.lesson.title[tr];
    title.hidden = !(pick.hidden = L.at > 0);   // on the first step the title is the list of the lessons
    if (!pick.hidden) {
      pick.replaceChildren(...LESSONS.map((l, i) => new Option((lessonsDone().includes(l.id) ? '✓ ' : '') + (i + 1) + '. ' + l.title[tr], l.id)));
      pick.value = L.lesson.id;
      pick.setAttribute('aria-label', LESSON_WORDS.pick[tr]);
    }
    document.getElementById('lessonAt').textContent = (L.at + 1) + ' / ' + L.lesson.steps.length;
    lessonText(document.getElementById('lessonSay'), text);
    let two = document.getElementById('lessonPair');
    two.hidden = !pair;
    two.classList.toggle('differ', s.text !== s.prog);
    if (pair) [LESSON_WORDS.mine[tr], 'ADD AL,' + (s.text === s.text ? s.text : '?'), LESSON_WORDS.theirs[tr], '04 ' + s.prog.toString(16).toUpperCase().padStart(2, '0')].forEach((t, i) => { two.children[i].textContent = t; });
    lessonPicture(pic, tr ? 'tr' : 'en');
    if (!btn && document.activeElement === go) box.focus();
    go.hidden = !btn; go.textContent = btn;
    let prev = document.getElementById('lessonPrev');
    prev.hidden = !L.at; prev.lastElementChild.textContent = LESSON_WORDS.prev[tr]; prev.setAttribute('aria-label', LESSON_WORDS.prev[tr]);
    let slides = document.getElementById('lessonSlides');   // the same course to read: the How to use page, in the same language
    slides.hidden = L.at > 0; slides.textContent = LESSON_WORDS.slides[tr];
    document.getElementById('lessonLangBtn').hidden = L.at > 0;   // chosen once, on the first step, and remembered
    document.getElementById('lessonLangBtn').textContent = tr ? 'EN' : 'TR';
    document.getElementById('lessonLangBtn').setAttribute('aria-label', tr ? 'Read the lesson in English' : 'Dersi Türkçe oku');
    document.getElementById('lessonX').setAttribute('aria-label', LESSON_WORDS.close[tr]);
  }
  let box = lessonRing(place.el, [L.at, told, now.fix, !!place.hidden, L.lesson.files && activeTabKey].join());
  let also = step.also && !told && LESSON_PLACES[step.also]();
  let lit = pic ? [] : lessonLit(box).concat(lessonShown(also) ? lessonBox(also) : []), turn = lessonArrow(!L.away && !locked && !fix && step.arrow);
  lessonDim(pic || (box && step.kind !== 'last') ? lit : null);
  if (turn && box && place.el.closest('#lns')) box = { ...box, right: Math.max(box.right, turn) };   // the balloon stands clear of the arrow
  lessonBalloon(box, lit, !!place.el && (place.el.id === 'rp' || !!place.el.closest('#lns, .lp')));
  if (s.onFile && !s.running && s.text === s.prog && lessonIc286 && s.ic === lessonIc286[0] + 1) lessonFly(lessonIc286[1]);
  let next = asmLines.find(l => l.addr === IP);
  lessonIc286 = s.onFile ? [s.ic, next && next.ln] : null;
}

// A drawing of the How to use page, fetched once. Its colours are the page's (var).
const lessonDrawings = {};
function lessonDrawing(name, lang) {
  let url = 'howto/img/' + name + '.' + lang + '.svg';
  return lessonDrawings[url] = lessonDrawings[url] || fetch(url).then(r => r.ok ? r.text() : Promise.reject())
    .then(t => new DOMParser().parseFromString(t, 'image/svg+xml').documentElement)
    .catch(() => { delete lessonDrawings[url]; return null; });   // no drawing: the sentence stands alone, and the next look asks again
}
function lessonPicture(name, lang) {
  let pic = document.getElementById('lessonPic');
  if (name && pic.dataset.now === name + '.' + lang && pic.firstChild) return;   // it is there, and may have moved
  pic.dataset.now = name && name + '.' + lang;
  document.getElementById('lesson').classList.toggle('pic', !!name);
  pic.hidden = !name; pic.textContent = '';
  if (name) lessonDrawing(name, lang).then(svg => {
    if (!svg || pic.dataset.now !== name + '.' + lang) return;   // another step by now
    svg = document.importNode(svg, true);
    let [, , w] = svg.getAttribute('viewBox').split(' ');
    ['width', 'height'].forEach(a => svg.removeAttribute(a));
    svg.style.setProperty('--w', w + 'px');
    pic.replaceChildren(svg);
    lessonLook();
  });
}
// Sets the drawing moving, as it says itself: data-go is the way of a part, data-at
// when it starts, data-dur how long it takes; data-gone fades it at the end, and
// data-end shows a part when all is over. The step is done then.
function lessonSend() {
  let L = lesson286, at = L.at, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let parts = [...document.querySelectorAll('#lessonPic [data-go]')], go = document.getElementById('lessonGo');
  let prev = document.getElementById('lessonPrev');
  if (L.moving) return;
  L.moving = true; go.disabled = prev.disabled = true;
  let runs = parts.map(p => {
    let [x, y] = p.dataset.go.split(',').map(Number), to = `translate(${x}px, ${y}px)`, gone = 'gone' in p.dataset;
    let run = p.animate([{ transform: 'none', opacity: 1 }, { transform: to, opacity: 1, offset: .92 }, { transform: to, opacity: gone ? 0 : 1 }],
      { delay: still ? 0 : +p.dataset.at, duration: still ? 1 : +p.dataset.dur, easing: 'linear', fill: 'forwards' });
    return run.finished.catch(() => {});
  });
  Promise.all(runs).then(() => {
    go.disabled = prev.disabled = false; L.moving = false;
    document.querySelectorAll('#lessonPic [data-end]').forEach(p => p.setAttribute('opacity', 1));
    if (lesson286 === L && L.at === at) { L.sent = at; lessonLook(); }
  });
}

// The way from the end of one line of the program to another, such as a JMP to the start.
// Returns how far right it goes, 0 when it is not shown.
function lessonArrow(ends) {
  let arrow = document.getElementById('lessonArrow');
  let [from, to] = (ends || []).map(n => LESSON_PLACES['line' + n]()), lines = lessonLines().map(n => LESSON_PLACES[n]()).filter(lessonShown);
  let boxes = [from, to].every(lessonShown) ? [from, to].map(lessonBox) : [];
  arrow.toggleAttribute('hidden', !boxes.length || lessonHides(from, boxes[0]) || lessonHides(to, boxes[1]));
  if (arrow.hasAttribute('hidden')) return 0;
  let [y, end] = boxes.map(b => Math.round((b.top + b.bottom) / 2)), way = end > y ? 6 : -6;
  let left = Math.max(...lines.map(l => lessonBox(l).right)), right = Math.round(left) + 26;   // past the longest line, clear of a ring round them all
  arrow.firstElementChild.setAttribute('d', `M${left + 6} ${y}H${right - 6}Q${right} ${y} ${right} ${y + way}V${end - way}Q${right} ${end} ${right - 6} ${end}H${left + 8}m7 -5l-7 5l7 5`);
  return right + 4;
}

// The ring lies over the page and takes no click. It is drawn from where the
// element is now, as a Step draws the registers and the line numbers anew.
// Returns where it is, null when it is not shown.
function lessonRing(el, key) {
  let ring = document.getElementById('lessonRing');
  if (!el || document.querySelector('.exp-ov:not([hidden]), .guide-ov:not([hidden]), .cmd-palette:not([hidden])')) { ring.hidden = true; return null; }
  let strip = document.getElementById('lesson').getBoundingClientRect();
  let top = lessonNarrow() && el.getBoundingClientRect().bottom > strip.top ? strip.bottom : 0;   // a button of the header is over the strip
  if (key !== lessonSeen286) {   // a new place: into view once, then the student scrolls freely
    lessonSeen286 = key;
    if (el.parentElement === lns) scrollToLine(+el.dataset.line);
    let r = lessonBox(el), tall = r.bottom - r.top > innerHeight - top;
    if (r.top < top || r.bottom > innerHeight || lessonHides(el, r)) el.scrollIntoView({ block: tall ? 'start' : 'center' });
  }
  let b = lessonBox(el);
  b.top = Math.max(b.top, top); b.bottom = Math.min(b.bottom, innerHeight);   // the part on the screen: on a phone the page scrolls under the balloon
  ring.hidden = b.top >= b.bottom || lessonHides(el, b);
  ring.style.left = b.left - 2 + 'px';
  ring.style.top = b.top - 2 + 'px';
  ring.style.width = b.right - b.left + 4 + 'px';
  ring.style.height = b.bottom - b.top + 4 + 'px';
  return ring.hidden ? null : b;
}
// What stays bright and what the balloon does not cover: the ring's place, the
// program's lines and the card of AL.
function lessonLit(box) {
  if (lesson286.lesson.files || lesson286.lesson.drawn) return box ? [box] : [];   // nothing runs: no line of a program, no AL
  let boxes = lessonLines().map(n => LESSON_PLACES[n]()).filter(e => lessonShown(e)).map(e => [e, lessonBox(e)]);
  let al = LESSON_PLACES.al(), card = al && al.closest('.rc');
  if (lessonShown(card)) boxes.push([card, card.getBoundingClientRect()]);
  return boxes.filter(([e, b]) => !lessonHides(e, b)).map(x => x[1]).concat(box || []);
}
// The rest of the page under a thin layer of its own background, which takes no click.
function lessonDim(lit) {
  let dim = document.getElementById('lessonDim');
  dim.hidden = !lit;
  if (!lit) return;
  // Each bright box once: where two overlap, evenodd would dim them again.
  let area = b => (b.right - b.left) * (b.bottom - b.top);
  let holds = (b, x, y) => b.left <= x && b.right >= x && b.top <= y && b.bottom >= y;
  let holes = lit.filter((a, i) => !lit.some((b, j) => j !== i && holds(b, (a.left + a.right) / 2, (a.top + a.bottom) / 2) && (area(b) > area(a) || (j < i && area(b) === area(a)))));
  let path = 'path(evenodd, "M0 0H' + innerWidth + 'V' + innerHeight + 'H0Z' + holes.map(b =>
    'M' + Math.round(b.left - 3) + ' ' + Math.round(b.top) + 'H' + Math.round(b.right + 3) + 'V' + Math.round(b.bottom) + 'H' + Math.round(b.left - 3) + 'Z').join('') + '")';
  if (dim.lessonPath !== path) dim.style.clipPath = dim.lessonPath = path;
}
const lessonNarrow = () => matchMedia('(max-width: 768px)').matches;
// The balloon beside the ring: the first side with room where it covers nothing
// bright. With no ring it stands at the top of the editor. beside: a line or a
// file, whose sides are free, so right comes first; a button has a row of buttons.
function lessonBalloon(box, lit, beside) {
  let el = document.getElementById('lesson'), side = '', x = '', y = '', arrow = 0;
  if (!lessonNarrow()) {
    let w = el.offsetWidth, h = el.offsetHeight, gap = 14, mid = box && (box.left + box.right) / 2;
    let fit = (v, size, room) => Math.max(8, Math.min(v, room - size - 8));
    let page = document.querySelector('.ed-wrap').getBoundingClientRect();
    x = fit(((el.classList.contains('pic') ? innerWidth : page.left + page.right) - w) / 2, w, innerWidth); y = 56;
    if (box) {
      let along = fit(mid - w / 2, w, innerWidth), up = fit(box.bottom - box.top > 2 * h ? (box.top + box.bottom - h) / 2 : box.top - 16, h, innerHeight);
      let at = { below: [along, box.bottom + gap], right: [box.right + gap, up], left: [box.left - gap - w, up], above: [along, box.top - gap - h] };
      let free = ([l, t]) => l >= 8 && t >= 8 && l + w <= innerWidth - 8 && t + h <= innerHeight - 8 &&
        !lit.some(b => l < b.right && l + w > b.left && t < b.bottom && t + h > b.top);
      side = (beside ? ['right', 'below', 'above', 'left'] : ['below', 'left', 'above', 'right']).find(k => free(at[k])) || '';
      if (side) [x, y] = at[side];
      else if (box.bottom - box.top > 2 * h && box.right - box.left > w) { x = (box.left + box.right - w) / 2; y = (box.top + box.bottom - h) / 2; }   // a whole part of the page: inside it
      else { x = innerWidth - w - 8; y = innerHeight - h - 8; }
      arrow = side === 'below' || side === 'above' ? mid - x : (box.top + box.bottom) / 2 - y;
    }
    x = Math.round(x) + 'px'; y = Math.round(y) + 'px';
  }
  if (el.style.left !== x) el.style.left = x;
  if (el.style.top !== y) el.style.top = y;
  if (el.dataset.side !== side) el.dataset.side = side;
  el.style.setProperty('--lesson-arrow', Math.round(arrow) + 'px');
}
// A line ran: its number goes from the line to AL, for the eye to follow.
function lessonFly(line) {
  let from = lessonNumberAt(line), al = LESSON_PLACES.al();
  if (!from || !lessonShown(al) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let a = from.getBoundingClientRect(), b = lessonBox(al), chip = document.createElement('div');
  if (lessonHides(from, a) || lessonHides(al, b)) return;
  chip.className = 'lesson-fly'; chip.textContent = from.textContent; chip.setAttribute('aria-hidden', 'true');
  document.body.appendChild(chip);
  let go = (x, y, o) => ({ transform: `translate(${x}px, ${y}px)`, opacity: o });
  let to = [b.right - chip.offsetWidth + 6, (b.top + b.bottom - chip.offsetHeight) / 2];
  let run = chip.animate([go(a.left - 6, a.top - 2, 1), { ...go(...to, 1), offset: .85 }, go(...to, 0)], { duration: 900, easing: 'ease-in-out' });
  run.onfinish = run.oncancel = () => chip.remove();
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

// A key pressed on the balloon is not for the board (core/io/state.js queues the
// keys pressed outside the editor); shortcuts and function keys go through.
['keydown', 'keypress'].forEach(t => document.getElementById('lesson').addEventListener(t, function (e) {
  if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'Enter' || e.key.length === 1)) e.stopPropagation();
}));
['scroll', 'resize'].forEach(t => addEventListener(t, () => { if (lesson286) lessonLook(); }, true));

lessonWelcome();
