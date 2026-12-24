import { normalize, digest, unseal, scanKey, storageKey, fresh } from './locks.js';
import { startSound, stopSound, soundRunning, observeGameSound, chime } from './game-sound.js';
import { letterEntry } from './letters.js';

const main = document.getElementById('journal');
const read = () => JSON.parse(localStorage.getItem(storageKey) || 'null') || fresh();
let state;
let notice = '';
let remixPlayer;
const current = () => state.history.at(-1);
// Request media playback inside the tap, before starting either audio engine.
function usePlaybackSession() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch { /* Browsers without a writable session use their normal audio route. */ }
}
function startGameAudio(check = false) {
  usePlaybackSession();
  return startSound(check);
}
function save() { localStorage.setItem(storageKey, JSON.stringify(state)); }
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function button(label, action, style = 'primary') {
  const node = el('button', style, label); node.type = 'button';
  node.addEventListener('click', () => perform(node, action));
  return node;
}
async function perform(control, action) {
  if (control.disabled) return;
  control.disabled = true;
  try { await action(); }
  catch (error) { retry(error); }
  finally { control.disabled = false; }
}
function retry(error, originalError) {
  const storageError = error?.name === 'QuotaExceededError' || error?.name === 'SecurityError';
  const text = storageError
    ? 'This journal needs browser storage to save your place. Allow website data, then reopen this page.'
    : 'The journal couldn’t open this page. Try again to return to your saved place.';
  const box = frame('The journal', 'A folded page');
  box.append(el('p', 'intro', text), button('Try again', () => location.reload()));
  // Keep diagnostic information on this device, available if the family asks for help.
  const details = el('details', 'credits');
  details.append(el('summary', '', 'Error details'));
  const pageLabel = state?.page === 'reveal' ? 'Reveal ' + (state.position + 1) : state?.page || 'Opening journal';
  details.append(el('p', '', pageLabel + ' · ' + (error?.name || 'Error') + ' · ' + (error?.message || 'Unknown error')));
  if (originalError && originalError.message !== error?.message) {
    details.append(el('p', '', 'While opening the page: ' + originalError.message));
  }
  const source = (originalError || error)?.stack?.split('\n').find(line => line.includes('journal.js'));
  if (source) details.append(el('p', '', source.slice(0, 220)));
  box.append(details);
}
async function recoverReveal(renderError) {
  const journal = state;
  const position = journal.position;
  const key = journal.reveals?.[position - 1]?.next;
  if (!key) { retry(renderError); return; }
  const loading = el('p', 'loading', 'Reopening this page…');
  main.replaceChildren(loading);
  try {
    const restored = await packet(key, { cache: 'reload' });
    if (state !== journal || !loading.isConnected) return;
    journal.reveals[position] = restored;
    if (journal.reveals[position - 1].nextPage) journal.reveals[position - 1].nextPage = restored;
    reveal();
    save();
    main.focus({ preventScroll: true });
  } catch (error) {
    if (state === journal && journal.position === position) retry(error, renderError);
  }
}
function redraw(focus = true, startMusic = false) {
  const pages = { cover, puzzle, clue, assembly, reveal };
  try {
    pages[state.page](startMusic);
  } catch (error) {
    if (state.page !== 'reveal') throw error;
    void recoverReveal(error);
    return false;
  }
  if (focus) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
  return true;
}
const soundPanel = el('aside', 'sound-panel');
soundPanel.hidden = true;
soundPanel.setAttribute('aria-label', 'Game sound');
const soundHelp = el('p', 'sound-help');
const soundStatus = el('p', 'feedback');
soundStatus.setAttribute('role', 'status');
const soundToggle = button('Turn on game sound', async () => {
  if (soundRunning()) {
    state.gameSound = false;
    stopSound();
    save();
  } else {
    try {
      await startGameAudio(true);
      if (soundPanel.hidden || document.hidden) { stopSound(); return; }
      state.gameSound = true;
      save();
    } catch {
      stopSound();
      soundStatus.textContent = 'Sound is unavailable. You can keep playing or try again.';
    }
  }
  updateSoundPanel(!soundPanel.hidden);
}, 'secondary');
soundPanel.append(soundHelp, soundToggle, soundStatus);
main.before(soundPanel);

function updateSoundPanel(visible) {
  soundPanel.hidden = !visible;
  if (!visible || !state?.gameSound) stopSound();
  if (!visible) return;
  const first = state.page === 'puzzle' && state.history.length === 1;
  soundHelp.textContent = first ? 'Tap Turn on game sound, then use your phone’s volume buttons while the music plays.' : '';
  soundHelp.hidden = !first;
  updateSoundLabel();
}

function updateSoundLabel(message) {
  soundToggle.textContent = soundRunning() ? 'Mute game sound' : state.gameSound ? 'Resume game sound' : 'Turn on game sound';
  if (message) soundStatus.textContent = message;
  else if (soundRunning()) soundStatus.textContent = '';
}
observeGameSound(updateSoundLabel);

// A fresh NFC tab may need another gesture. Honor the saved preference on the
// first interaction with the puzzle while keeping the explicit toggle available.
function resumeOnInteraction(event) {
  if (!event.isTrusted || soundPanel.hidden || document.hidden || !state?.gameSound ||
      soundRunning() || soundPanel.contains(event.target)) return;
  startGameAudio().then(() => updateSoundPanel(!soundPanel.hidden)).catch(() => {});
}
document.addEventListener('click', resumeOnInteraction);
document.addEventListener('keydown', resumeOnInteraction);
function silencePage() {
  stopSound();
  remixPlayer?.pause();
  if (!soundPanel.hidden) updateSoundPanel(true);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) silencePage(); });

function frame(kicker, title, style = '', game = false) {
  updateSoundPanel(game);
  if (state?.page !== 'reveal' || !style.startsWith('unfold')) remixPlayer?.pause();
  main.replaceChildren();
  const card = el('article', 'folio ' + style);
  const ribbon = el('span', 'ribbon'); ribbon.ariaHidden = 'true';
  card.append(ribbon);
  const content = el('div', 'inner');
  const heading = el('h1', '', title);
  content.append(el('p', 'kicker', kicker), heading);
  card.append(content); main.append(card);
  return content;
}
function ornament() {
  const mark = el('div', 'ornament', '✦'); mark.ariaHidden = 'true'; return mark;
}
function cover() {
  const box = frame('A Christmas mystery', '', 'cover');
  const heading = box.querySelector('h1');
  heading.textContent = 'The Unwritten';
  heading.append(el('em', '', 'Journey'));
  const art = el('img', 'frontispiece'); art.src = './frontispiece.jpg'; art.alt = '';
  box.append(art, el('p', 'dedication', 'For Rachel & Anna'), ornament(), button('Begin the mystery', startingPage));
}
function startingPage() {
  const box = frame('Inside the cover', 'The first page');
  box.append(ornament(), el('p', 'verse', 'Open your leather journal and read the words written inside its front cover. Follow them together.'), button('Close the journal', cover, 'secondary'));
}
function blocked() {
  history.replaceState(null, '', location.pathname + location.search);
  const box = frame('A folded page', 'Keep your place');
  box.append(ornament(), el('p', 'verse', 'This discovery belongs to a later part of your journey. Revisit what you have already uncovered.'), button('Return to the journal', () => redraw()));
}
function formWith(label, handler) {
  const form = el('form');
  const submit = el('button', 'primary', label);
  submit.type = 'submit';
  const feedback = el('p', 'feedback'); feedback.setAttribute('role', 'status');
  form.addEventListener('submit', e => {
    e.preventDefault(); perform(submit, () => handler(feedback));
  });
  return { form, submit, feedback };
}
function puzzle() {
  const record = current();
  const ch = record.chapter;
  const box = frame('Password riddle', ch.title, '', true);
  if (state.history.length === 1) {
    box.append(el('p', 'intro', 'Solve each riddle on this phone. When a clue leads you to a new gift, hold the phone near that gift to turn the page.'));
  }
  if (notice) { box.append(el('p', 'success', notice)); notice = ''; }
  box.append(ornament(), el('p', 'verse', ch.riddle));
  const entry = letterEntry(ch.layout, { label: 'Password', vowels: record.vowels });
  const { form, submit, feedback } = formWith('Unlock', async message => {
    const reward = await unseal(ch.lock, normalize(entry.value()));
    if (!reward) { message.textContent = 'Not quite. Every word may hold a clue.'; return; }
    if (!reward.reveal) chime('solved');
    record.reward = reward;
    if (reward.clue) state.page = 'clue';
    if (reward.assembly) { state.page = 'assembly'; notice = 'A new clue has been unlocked.'; }
    if (reward.reveal) {
      state.page = 'reveal'; state.position = 0; state.reveals = [reward.reveal]; notice = 'A new clue has been unlocked.';
    }
    save(); redraw();
  });
  const answer = el('section', 'answer');
  answer.append(el('h2', 'field-label', 'The password'));
  form.append(entry.group, submit, feedback); answer.append(form); box.append(answer);
  if (record.vowels) {
    const note = el('p', 'earned', 'Memory unlocked. Your vowels are revealed.'); note.setAttribute('role', 'status'); box.append(note);
  } else {
    const hint = button('Earn Your Vowels', () => {
      panel.hidden = !panel.hidden; hint.setAttribute('aria-expanded', String(!panel.hidden));
      if (!panel.hidden) panel.querySelector('h2').focus();
    }, 'secondary');
    hint.setAttribute('aria-expanded', 'false'); hint.setAttribute('aria-controls', 'memory');
    const panel = trivia(record, entry); panel.id = 'memory'; panel.hidden = true;
    box.append(hint, panel);
  }
}
function trivia(record, passwordEntry) {
  const t = record.chapter.trivia;
  const panel = el('section', 'trivia');
  const heading = el('h2', '', 'A family memory'); heading.tabIndex = -1;
  panel.append(heading, el('p', 'question', t.question));
  let value;
  const { form, submit, feedback } = formWith('Check memory', async message => {
    let result;
    for (const hint of record.chapter.hints) {
      result = await unseal(hint, normalize(value()));
      if (result) break;
    }
    if (!result) { message.textContent = 'Think back. That memory might need another look.'; return; }
    const draft = passwordEntry.boxes.map(b => b.value);
    chime('memory');
    record.vowels = result; save(); puzzle();
    const boxes = main.querySelectorAll('.answer input');
    boxes.forEach((box, i) => { if (!box.readOnly) box.value = draft[i]; });
    [...boxes].find(box => !box.readOnly)?.focus();
  });
  if (t.options) {
    const fieldset = el('fieldset', 'options');
    fieldset.append(el('legend', 'sr', t.question));
    for (const option of t.options) {
      const label = el('label'); const input = el('input');
      input.type = 'radio'; input.name = 'memory'; input.value = option; input.required = true;
      label.append(input, document.createTextNode(option)); fieldset.append(label);
    }
    form.append(fieldset);
    value = () => form.elements.memory.value;
  } else {
    const entry = letterEntry(t.layout, { label: 'Memory', suffix: t.suffix });
    form.append(entry.group); value = entry.value;
  }
  form.append(submit, feedback); panel.append(form); return panel;
}
// Some unlocked clues and gift labels were saved with an earlier edition.
function printedLine(tag, style, text, prefix = '') {
  const node = el(tag, style, prefix + text);
  if (/^(I bear the name of a land|English breakfast tea$|A morning tradition from England\.$)/i.test(text)) {
    digest('correction/' + text).then(packet).then(updated => {
      node.textContent = prefix + updated;
    }).catch(() => { /* The saved line remains readable offline. */ });
  }
  return node;
}
function clue() {
  const box = frame('A new clue has been unlocked.', 'A clue to carry', 'paper', true);
  box.append(ornament(), printedLine('p', 'verse', current().reward.clue), el('p', 'instruction', 'Find the object and scan its hidden tag to turn the page.'));
}
function assembly() {
  const record = current();
  const config = record.reward.assembly;
  const box = frame('From your journal', config.title, '', true);
  if (!config.menu) {
    // Recover the new interface for a fourth chapter saved before the update.
    const parts = ['matching', ...state.history.map(entry => entry.tag), JSON.stringify(config.matches)];
    digest(parts.join('/')).then(packet).then(menu => {
      if (current() !== record || state.page !== 'assembly') return;
      config.menu = menu; save(); assembly();
    }).catch(retry);
    return;
  }
  if (notice) { box.append(el('p', 'success', notice)); notice = ''; }
  const { instructions, gifts, passwords } = config.menu;
  box.append(el('p', 'copy', instructions));
  const picks = record.picks ||= {};
  const { form, submit, feedback } = formWith(config.button, async message => {
    const phrase = gifts.map(gift => gift.id + '/' + normalize(picks[gift.id] || '')).join('|');
    const chapter = await unseal(config.lock, phrase);
    if (!chapter) { message.textContent = config.wrong; return; }
    chime('matched');
    state.history.push({ chapter, tag: null }); state.page = 'puzzle';
    notice = config.success; save(); redraw();
  });
  gifts.forEach((gift, i) => {
    const row = el('fieldset', 'pair');
    row.append(printedLine('legend', '', gift.label, (i + 1) + '. '));
    const choices = el('div', 'options');
    for (const password of passwords) {
      const label = el('label');
      const radio = el('input');
      radio.type = 'radio'; radio.name = gift.id; radio.value = password; radio.required = true;
      radio.checked = picks[gift.id] === password;
      radio.addEventListener('change', () => {
        picks[gift.id] = password;
        feedback.textContent = '';
        save();
      });
      label.append(radio, document.createTextNode(password)); choices.append(label);
    }
    row.append(choices); form.append(row);
  });
  form.append(submit, feedback); box.append(form);
}
function photograph(photo) {
  const figure = el('figure');
  const image = el('img'); image.src = photo.src; image.alt = photo.caption; image.loading = 'lazy'; image.decoding = 'async';
  figure.append(image, el('figcaption', '', photo.caption)); return figure;
}
function photoCredits(photos) {
  const credits = el('details', 'credits'); credits.append(el('summary', '', 'Photography credits'));
  photos.forEach(photo => {
    const p = el('p');
    const source = el('a', '', photo.caption); source.href = photo.source;
    p.append(source, document.createTextNode(' · ' + photo.author + ' · '));
    if (photo.licenseURL) { const license = el('a', '', photo.license); license.href = photo.licenseURL; p.append(license); }
    else p.appendChild(document.createTextNode(photo.license));
    credits.append(p);
  });
  credits.append(el('p', '', 'Photographs resized and converted to WebP.')); return credits;
}
function createRemixPlayer(source) {
  const player = el('div', 'announcement-music');
  const audio = el('audio');
  audio.preload = 'none';
  const feedback = el('p', 'feedback');
  feedback.setAttribute('role', 'status');
  const openAudio = el('a', '', 'Open soundtrack in Safari');
  openAudio.href = source;
  openAudio.target = '_blank';
  openAudio.rel = 'noopener';
  function playbackHelp(message) {
    feedback.replaceChildren(document.createTextNode(message + ' '), openAudio);
  }
  async function play() {
    usePlaybackSession();
    feedback.textContent = '';
    try {
      if (!audio.hasAttribute('src') || audio.error) audio.src = source;
      await audio.play();
    } catch {
      if (player.isConnected) playbackHelp('Tap Play music to try again.');
    }
  }
  const toggle = button('Play music', () => {
    if (!audio.paused) audio.pause();
    else return play();
  });
  const updateLabel = () => { toggle.textContent = audio.paused || audio.ended ? 'Play music' : 'Pause music'; };
  audio.addEventListener('playing', () => { feedback.textContent = ''; updateLabel(); });
  audio.addEventListener('pause', updateLabel);
  audio.addEventListener('ended', updateLabel);
  audio.addEventListener('error', () => {
    toggle.textContent = 'Play music';
    playbackHelp('The music couldn’t play. Tap Play music to try again.');
  });
  // Keep the media element mounted as the reveal cards are replaced.
  audio.hidden = true;
  document.body.append(audio);
  player.append(toggle, feedback);
  return { controls: player, play, pause: () => audio.pause() };
}
function showRemix(box, startMusic) {
  // Older saved title cards predate the explicit soundtrack cue.
  const cueIndex = state.reveals.findIndex(s => s.startsMusic || (s.kind === 'interlude' && s.subtitle));
  if (cueIndex < 0 || state.position < cueIndex) { remixPlayer?.pause(); return; }
  const cue = state.reveals[cueIndex];
  function mount(source) {
    if (!box.isConnected) return;
    remixPlayer ||= createRemixPlayer(source);
    box.append(remixPlayer.controls);
    if (startMusic) void remixPlayer.play();
  }
  if (cue.soundtrack) { mount(cue.soundtrack); return; }
  const letterIndex = state.reveals.findIndex(s => s.kind === 'letter');
  if (letterIndex > 0) {
    mount('./leaves/' + state.reveals[letterIndex - 1].next + '.mp3');
    return;
  }
  const key = state.reveals[cueIndex - 1].next;
  async function loadSavedCue() {
    try {
      const latest = await packet(key, { cache: 'no-cache' });
      if (!box.isConnected) return;
      if (!latest.soundtrack) throw new Error('Soundtrack unavailable');
      cue.soundtrack = latest.soundtrack;
      if (latest.nextPage) cue.nextPage = latest.nextPage;
      save(); mount(cue.soundtrack);
    } catch {
      if (box.isConnected) box.append(retryButton);
    }
  }
  const retryButton = button('Load music', async () => { retryButton.remove(); await loadSavedCue(); }, 'secondary');
  void loadSavedCue();
}
function reveal(startMusic = false) {
  const screen = state.reveals[state.position];
  document.body.dataset.theme = state.complete || state.position > 1 ? 'coast' : state.position === 1 ? 'morning' : 'dawn';
  const box = frame(screen.kind === 'letter' ? screen.period : screen.kind === 'place' ? 'Our summer together' : 'The connection', screen.title, 'unfold ' + screen.kind);
  if (notice) { box.prepend(el('p', 'success', notice)); notice = ''; }
  if (screen.subtitle) box.append(el('p', 'subtitle', screen.subtitle));
  showRemix(box, startMusic);
  if (screen.kind === 'pairs') {
    const list = el('dl', 'meanings');
    screen.pairs.forEach(([term, meaning]) => list.append(printedLine('dt', '', term), printedLine('dd', '', meaning)));
    box.append(list);
  }
  if (screen.kind === 'place') {
    const intro = el('p', 'intro', screen.intro);
    const list = el('ul', 'plans');
    const showPlans = plans => list.replaceChildren(...plans.map(plan => el('li', '', plan)));
    showPlans(screen.plans);
    box.append(photograph(screen.photos[0]), intro, el('h2', '', 'What we’re planning'), list);
    // Saved journals retain the text from their first visit. Revalidate this
    // already-unlocked page while keeping its saved copy available offline.
    const source = state.reveals[state.position - 1]?.next;
    if (source) {
      packet(source, { cache: 'no-cache' }).then(latest => {
        if (!intro.isConnected) return;
        if (latest.intro === screen.intro && JSON.stringify(latest.plans) === JSON.stringify(screen.plans)) return;
        screen.intro = latest.intro;
        screen.plans = latest.plans;
        intro.textContent = screen.intro;
        showPlans(screen.plans);
        save();
      }).catch(() => { /* Continue using the saved travel plans. */ });
    }
    const gallery = el('div', 'gallery'); screen.photos.slice(1).forEach(photo => gallery.append(photograph(photo)));
    box.append(gallery, photoCredits(screen.photos));
  }
  if (screen.kind === 'letter') {
    // Keep the dedication and trip details together in a portrait keepsake.
    const postcard = el('section', 'postcard');
    const view = screen.photos?.[0] || state.reveals.findLast(s => s.kind === 'place')?.photos?.[0];
    if (view) {
      const image = el('img', 'postcard-view'); image.src = view.src; image.alt = view.caption; postcard.append(image);
    }
    postcard.append(el('p', 'dedication', 'For ' + screen.recipients), el('h2', '', screen.trip),
      el('p', 'destinations', screen.destinations), el('p', 'occasion', screen.occasion));
    box.append(postcard);
    const letter = el('div', 'personal'); screen.letter.forEach(p => letter.append(el('p', '', p)));
    letter.append(el('p', 'signoff', screen.signoff), el('p', 'signature', screen.signature)); box.append(letter);
    if (view) box.append(photoCredits([view]));
  }
  if (state.complete) {
    const nav = el('nav', 'archive'); nav.setAttribute('aria-label', 'Revisit your keepsake');
    state.reveals.forEach((seen, i) => {
      if ((seen.short || seen.kind === 'letter') && i !== state.position) nav.append(button(seen.short || 'Christmas announcement', () => {
        state.position = i; save(); redraw();
      }, 'secondary'));
    });
    box.append(nav);
  } else if (screen.next) {
    function advance(next) {
      if (!box.isConnected || state.reveals[state.position] !== screen) return;
      state.reveals.push(next); state.position++;
      state.complete = !next.next;
      // Persist the next card only after it renders, or after recovery succeeds.
      if (redraw(true, next.startsMusic === true)) save();
    }
    // Prepare the title card before the Continue tap. Safari can then start
    // playback in that gesture even on a slow connection.
    if (screen.nextStartsMusic ?? (screen.kind === 'pairs')) {
      let ready;
      const prepare = async () => {
        try {
          ready = await packet(screen.next, { cache: 'no-cache' });
          nextButton.textContent = 'Continue';
        } catch {
          nextButton.textContent = 'Retry loading the next page';
        } finally {
          nextButton.disabled = false;
        }
      };
      const nextButton = button('Continue', () => ready ? advance(ready) : prepare());
      nextButton.disabled = true;
      box.append(nextButton);
      void prepare();
    } else {
      const feedback = el('p', 'feedback');
      feedback.setAttribute('role', 'status');
      const nextButton = button('Continue', async () => {
        feedback.textContent = '';
        let next = screen.nextPage;
        if (!next) {
          try {
            next = await packet(screen.next, { cache: 'no-cache' });
          } catch {
            // Previously saved title cards lack the bundled destination. Its
            // updated title packet provides a second route to the same page.
            if (screen.startsMusic || (screen.kind === 'interlude' && screen.subtitle)) {
              const titleKey = state.reveals[state.position - 1]?.next;
              if (titleKey) {
                try { next = (await packet(titleKey, { cache: 'reload' })).nextPage; }
                catch { /* Keep the current card available for a retry. */ }
              }
            }
          }
        }
        if (next) advance(next);
        else feedback.textContent = 'The next page couldn’t load. Check your connection and tap Continue again.';
      });
      box.append(nextButton, feedback);
    }
  }
}
async function packet(name, options) {
  const response = await fetch('./leaves/' + name + '.json', options);
  if (!response.ok) { const error = new Error('Page unavailable'); error.status = response.status; throw error; }
  return response.json();
}
async function openTag() {
  state = read(); notice = ''; document.body.removeAttribute('data-theme');
  const tag = location.hash.slice(1);
  if (tag && !state.complete && !state.history.some(record => record.tag === tag)) {
    const last = current();
    if (!/^[a-f0-9]{32}$/.test(tag) || (last && !last.reward?.pass)) { blocked(); return; }
    const key = scanKey(tag, last?.reward?.pass);
    let chapter;
    try { chapter = await unseal(await packet(await digest(key)), key); }
    catch (error) { if (error.status === 404) { blocked(); return; } throw error; }
    if (!chapter) { blocked(); return; }
    state.history.push({ chapter, tag }); state.page = 'puzzle'; save();
  }
  // Remove scanned secrets from the visible address and leave a stable resume URL.
  if (tag) history.replaceState(null, '', location.pathname + location.search);
  redraw(false);
}
function start() { openTag().catch(retry); }
window.addEventListener('hashchange', start);
window.addEventListener('pagehide', silencePage);
window.addEventListener('pageshow', e => { if (e.persisted) start(); });
window.addEventListener('storage', e => { if (e.key === storageKey || e.key === null) start(); });
start();
