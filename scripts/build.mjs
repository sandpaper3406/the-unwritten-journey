import { readFile, writeFile, cp, mkdir, readdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chapters, screens, reconstruction } from '../host/experience.mjs';
import { digest, seal, scanKey, normalize, fresh } from '../web/locks.js';

export const root = dirname(dirname(fileURLToPath(import.meta.url)));
const directory = join(root, 'dist');
const privateSeed = '7a1077b2d19f42ef9453fb5b1dd8f086';
const stamp = value => digest(privateSeed + '/' + value);
async function writePacket(name, value) {
  await writeFile(join(directory, 'leaves', name + '.json'), JSON.stringify(value));
}
// Pages caches each URL independently. Give the entry points and their module
// imports a shared revision so a returning browser loads a consistent UI.
async function versionClientAssets() {
  const assets = ['journal.css', 'journal.js', 'letters.js', 'locks.js', 'game-sound.js'];
  const sources = await Promise.all(assets.map(name => readFile(join(directory, name), 'utf8')));
  const revision = (await digest(sources.join('\0'))).slice(0, 16);
  const pages = (await readdir(directory)).filter(name => name.endsWith('.html'));
  for (const name of [...pages, ...assets.filter(name => name.endsWith('.js'))]) {
    const path = join(directory, name);
    const source = await readFile(path, 'utf8');
    const versioned = source.replace(/(["'])(\.\/[\w.-]+\.(?:js|css))\1/g,
      (_, quote, file) => quote + file + '?v=' + revision + quote);
    if (versioned !== source) await writeFile(path, versioned);
  }
}
export async function build({ rehearsal = false } = {}) {
  await rm(directory, { force: true, recursive: true });
  await cp(join(root, 'web'), directory, { recursive: true });
  await versionClientAssets();
  await mkdir(join(directory, 'leaves'));
  // Previously earned pages keep their original text in browser storage.
  // Address each correction by the full line the player has already unlocked.
  const tea = chapters.find(ch => ch.id === 'ink');
  const teaPair = screens[0].pairs.find(([gift]) => gift === tea.object);
  const corrections = [
    ['I bear the name of a land far from my roots.\nI accompany the first meal of the day.\nMy leaves shall never grow again,\nYet warmth brings them back to life.', chapters[0].clue],
    ['English breakfast tea', tea.object],
    ['English Breakfast Tea', teaPair[0]],
    ['A morning tradition from England.', teaPair[1]]
  ];
  for (const [oldText, newText] of corrections) {
    await writePacket(await digest('correction/' + oldText), newText);
  }
  const credits = JSON.parse(await readFile(join(root, 'host/photos.json')));
  const finished = [];
  // Preserve the audio URL used by previously published announcements.
  const letterIndex = screens.findIndex(screen => screen.kind === 'letter');
  const audioName = await stamp('screen/' + letterIndex) + '.mp3';
  await cp(join(root, 'host/announcement.mp3'), join(directory, 'leaves', audioName));
  for (const [index, screen] of screens.entries()) {
    const photos = [];
    for (const name of screen.photos || []) {
      const filename = (await stamp('photo/' + name)).slice(0, 32) + '.webp';
      await cp(join(root, 'host/photos', name + '.webp'), join(directory, 'leaves', filename));
      photos.push({ ...credits[name], src: './leaves/' + filename });
    }
    finished.push({ ...screen, photos,
      soundtrack: screen.startsMusic ? './leaves/' + audioName : undefined,
      nextStartsMusic: Boolean(screens[index + 1]?.startsMusic),
      next: index + 1 < screens.length ? await stamp('screen/' + (index + 1)) : null });
  }
  // The title card is fetched before the music starts. Carry the following
  // destination's text and photo references with it so Continue works offline.
  for (const [index, screen] of finished.entries()) {
    if (screen.startsMusic) screen.nextPage = finished[index + 1];
  }
  for (let i = 1; i < finished.length; i++) await writePacket(await stamp('screen/' + i), finished[i]);
  const snapshots = {};
  const state = fresh();
  function keep(name) { if (rehearsal) snapshots[name] = structuredClone(state); }
  keep('Closed journal');
  const physical = chapters.filter(ch => ch.tag);
  const book = {};
  let assembled;
  for (const ch of [...chapters].reverse()) {
    let reward;
    if (!ch.tag) reward = { reveal: finished[0] };
    else if (ch.clue) reward = { clue: ch.clue, pass: await stamp('after/' + ch.id) };
    else {
      // Older saved journals and cached clients use these alias tables.
      const matches = await Promise.all(physical.map(async row => {
        const entries = await Promise.all(row.aliases.map(async alias => [await digest(normalize(alias)), row.id]));
        return Object.fromEntries(entries);
      }));
      const phrase = physical.map(row => row.id + '/' + normalize(row.password)).join('|');
      const menu = {
        instructions: reconstruction.paragraphs[0],
        gifts: physical.map(row => ({ id: row.id, label: row.matchLabel || row.object })),
        passwords: physical.map(row => row.password).sort()
      };
      // A journal already saved with the text form can load just the new choices.
      const oldMenuKey = await digest(['matching', ...physical.map(row => row.tag), JSON.stringify(matches)].join('/'));
      await writePacket(oldMenuKey, menu);
      assembled = { ...reconstruction, menu, matches, lock: await seal(book[ch.next].chapter, phrase) };
      reward = { assembly: assembled };
    }
    const { answer, alternatives = [], ...trivia } = ch.trivia;
    const masks = [...normalize(ch.password)].map(c => /[AEIOU]/.test(c) ? c : '');
    const hints = await Promise.all([...new Set([answer, ...alternatives].map(normalize))].map(key => seal(masks, key)));
    const chapter = { id: ch.id, title: ch.title, riddle: ch.riddle, layout: ch.password.replace(/[A-Z]/g, '_'), trivia, hints,
      lock: await seal(reward, normalize(ch.password)) };
    book[ch.id] = { chapter, masks, reward };
  }
  for (const [i, item] of chapters.entries()) {
    const { chapter, masks, reward } = book[item.id];
    if (item.tag) {
      const previous = i ? await stamp('after/' + chapters[i - 1].id) : '';
      const key = scanKey(item.tag, previous);
      await writePacket(await digest(key), await seal(chapter, key));
    }
    const record = { chapter, tag: item.tag || null };
    state.history.push(record);
    state.page = 'puzzle';
    keep(item.title);
    record.vowels = masks;
    keep(item.title + ' · earned vowels');
    record.reward = reward;
    if (reward.clue) { state.page = 'clue'; keep(item.title + ' · physical clue'); }
    if (reward.assembly) { state.page = 'assembly'; keep('Reconstruction'); }
  }
  for (const [i, screen] of finished.entries()) {
    state.page = 'reveal'; state.position = i; state.reveals.push(screen); state.complete = !screen.next;
    keep(screen.kind === 'letter' ? 'Completed Christmas announcement' : 'Reveal · ' + screen.title);
  }
  return snapshots;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await build();
