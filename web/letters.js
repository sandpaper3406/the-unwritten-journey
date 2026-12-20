import { normalize } from './locks.js';
export function letterEntry(layout, { label, vowels = [], suffix = '' }) {
  const group = document.createElement('div');
  group.className = 'letters';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', label);
  const boxes = [];
  const total = [...layout].filter(c => c === '_').length;
  const nextFree = (from, direction) => {
    for (let i = from + direction; i >= 0 && i < boxes.length; i += direction) {
      if (!boxes[i].readOnly) return boxes[i];
    }
  };
  function distribute(start, text) {
    const letters = normalize(text).replace(/[^A-Z]/g, '').split('');
    if (!letters.length) return;
    // Full-answer paste replaces the entire answer, even from a middle box.
    if (letters.length >= total) {
      boxes.forEach((box, i) => { if (!box.readOnly) box.value = letters[i]; });
      boxes.filter(box => !box.readOnly).at(-1)?.focus();
      return;
    }
    let last = start;
    for (let i = start; i < total && letters.length; i++) {
      if (!boxes[i].readOnly) { boxes[i].value = letters.shift(); last = i; }
    }
    (nextFree(last, 1) || boxes[last]).focus();
  }
  for (const word of layout.split(' ')) {
    const wrapper = document.createElement('span');
    wrapper.className = 'word';
    for (const character of word) {
      if (character !== '_') {
        const fixed = document.createElement('span'); fixed.textContent = character; wrapper.append(fixed);
        continue;
      }
      const i = boxes.length;
      const input = document.createElement('input');
      input.type = 'text'; input.inputMode = 'text'; input.autocapitalize = 'characters';
      input.autocomplete = 'off'; input.spellcheck = false;
      input.setAttribute('autocorrect', 'off');
      input.setAttribute('aria-label', label + ', letter ' + (i + 1) + ' of ' + total + (vowels[i] ? ', earned vowel ' + vowels[i] : ''));
      if (vowels[i]) { input.value = vowels[i]; input.readOnly = true; input.tabIndex = -1; }
      input.addEventListener('focus', () => input.select());
      input.addEventListener('click', () => input.select());
      input.addEventListener('paste', e => {
        e.preventDefault();
        distribute(i, e.clipboardData.getData('text'));
      });
      input.addEventListener('beforeinput', e => {
        if (e.inputType === 'insertText' && !e.isComposing && e.data && e.cancelable) {
          e.preventDefault(); distribute(i, e.data);
        }
        if (e.inputType === 'deleteContentBackward' && !input.value) {
          const prev = nextFree(i, -1);
          if (prev) { e.preventDefault(); prev.focus(); prev.value = ''; }
        }
      });
      input.addEventListener('input', e => {
        if (e.isComposing || !input.value) return;
        const value = input.value; input.value = ''; distribute(i, value);
      });
      input.addEventListener('keydown', e => {
        if (e.key === 'Backspace' && !input.value) {
          const prev = nextFree(i, -1);
          if (prev) { e.preventDefault(); prev.focus(); prev.value = ''; }
        }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault(); nextFree(i, e.key === 'ArrowLeft' ? -1 : 1)?.focus();
        }
      });
      boxes.push(input); wrapper.append(input);
    }
    group.append(wrapper);
  }
  if (suffix) { const word = document.createElement('span'); word.textContent = suffix; group.append(word); }
  return { group, boxes, value: () => boxes.map(box => box.value).join('') };
}
