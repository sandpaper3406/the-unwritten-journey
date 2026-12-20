// Private host configuration. NFC identifiers and seals are permanent once tags are written.
export const baseURL = 'https://sandpaper3406.github.io/the-unwritten-journey/';
export const chapters = [
  {
    id: 'leaf', title: 'The Journey', object: 'Leather journal', tag: 'e1f9bd2302e7476c81ac9840a28b4a9d',
    aliases: ['Journal', 'Leather journal', 'Diary', 'Notebook', 'Leather notebook', 'The journal'],
    riddle: 'I have wings that never beat,\nA tail that never wags,\nAnd a belly filled with strangers.\nI cross the world without leaving a road behind.',
    password: 'AIRPLANE',
    trivia: { question: 'How would someone describe your dog in three letters?', layout: '___', answer: 'FAT' },
    clue: 'I bear the name of a land far from my roots.\nI accompany the first meal of the day.\nMy leaves shall never grow again,\nYet warmth brings them back to life.',
    next: 'ink'
  }, {
    id: 'ink', title: 'The Performance', object: 'English breakfast tea', tag: '940b8a36c5f04fd995a740596f0af28e',
    aliases: ['Tea', 'Tea tin', 'English breakfast tea', 'Breakfast tea', 'Tin of tea', 'English tea', 'Tea leaves'],
    riddle: 'My first is where the sun finds rest.\nMy second is where all stories conclude.\nTogether, they name a place\nWhere stories begin anew each evening.',
    password: 'WEST END',
    trivia: { question: 'What was the brand of the rental car that we drove in Germany?', options: ['Audi', 'Volkswagen', 'Škoda', 'BMW'], answer: 'Škoda', alternatives: ['Skoda'] },
    clue: 'Built within chambers of six equal sides,\nA golden treasure patiently resides.\nOne is enough to sweeten your day,\nYet two may have something more to say.',
    next: 'vellum'
  }, {
    id: 'vellum', title: 'The Melody', object: 'One of the two honey jars', tag: '93d5328e585043a0afd3b27c8660cc3f',
    aliases: ['Honey', 'Honey jars', 'Two jars of honey', 'Honey Honey', 'Honey jar', 'Jar of honey', 'Two honey jars', 'Jars of honey'],
    riddle: 'I wear no crown, yet I reign.\nMy kingdom has a dance floor.\nMy subjects move to music,\nAnd forever I am seventeen.',
    password: 'DANCING QUEEN',
    trivia: { question: 'What is Dad’s favorite milkshake flavor?', options: ['Vanilla', 'Chocolate', 'Mint Chip', 'Cookies & Cream'], answer: 'Chocolate' },
    clue: 'From silver leaves and ancient trees,\nA golden treasure finds its way.\nThough often found upon the table,\nThis one soothes your hands each day.',
    next: 'quill'
  }, {
    id: 'quill', title: 'The Destination', object: 'Greek olive oil hand lotion', tag: '310b37e95cd8472c97da6f154b8154c2',
    aliases: ['Lotion', 'Hand lotion', 'Hand cream', 'Olive oil lotion', 'Olive oil hand lotion', 'Greek olive oil hand lotion', 'Olive oil hand cream', 'Greek lotion'],
    riddle: 'I am surrounded but never imprisoned.\nYou cannot reach me by road alone.\nMy borders are drawn by water,\nAnd the waves never leave me lonely.',
    password: 'ISLAND',
    trivia: { question: 'Anna once described how good a cheeseburger was by comparing it to another restaurant. How good was it?', layout: '______’_', suffix: 'good', answer: 'SKINNY’S', alternatives: ['SKINNYS'] },
    next: 'binding'
  }, {
    id: 'binding', title: 'The Final Mystery',
    riddle: 'Three invitations sent in the name of a woman who never wrote them.\n\nA diary holding the secrets of 1979.\n\nA daughter preparing to marry, and a mother confronting her past.\n\nA young woman arriving on an island with dreams of a life of her own.\n\nA hotel given a second beginning, on an island no map can find.\n\nWhat story connects them all?',
    password: 'MAMMA MIA',
    trivia: { question: 'When Anna was little, she was afraid to go to Sunday School. There was one person who stayed with her so she wouldn’t be afraid. Who was it?', layout: '______', answer: 'BERNIE' }
  }
];
export const reconstruction = {
  title: 'Every Piece Has a Place',
  paragraphs: ['You have followed the clues and uncovered four secrets.', 'Each object carried a meaning. Each password revealed another piece of the story.', 'Reconstruct your journey in the order you experienced it. Pair each object with the secret it unlocked.', 'Only when every piece finds its place will the whole story be revealed.'],
  button: 'Bring the Pieces Together',
  wrong: 'Every piece belongs somewhere. Look back at the journey you have taken.',
  success: 'All the pieces are in place. But what story do they tell?'
};
export const screens = [
  { kind: 'pairs', title: 'The gifts', pairs: [
    ['The Journal', 'Donna’s diary and the secrets of a summer long ago.'],
    ['English Breakfast Tea', 'A morning tradition from England.'],
    ['Two Jars of Honey', 'Honey, Honey.'],
    ['Greek Olive Oil Hand Lotion', 'A little piece of Greece.']
  ] },
  { kind: 'pairs', title: 'The passwords', pairs: [
    ['AIRPLANE', 'Our method of travel.'], ['WEST END', 'Our theatrical destination.'],
    ['DANCING QUEEN', 'A familiar ABBA melody.'], ['ISLAND', 'Where our summer adventure awaits.']
  ] },
  { kind: 'interlude', title: 'Mamma Mia!', subtitle: 'Here We Go Again!' },
  { kind: 'place', short: 'London', title: 'Our journey begins in London.', intro: 'We are heading to England to experience Mamma Mia! live on London’s West End.',
    plans: ['Mamma Mia! at the Novello Theatre.', 'Mamma Mia! The Party at The O2, an immersive Greek dining and theatrical experience.', 'Exploring London together as a family.'], photos: ['thames', 'theatre', 'dining'] },
  { kind: 'interlude', title: 'But our adventure doesn’t end in London.' },
  { kind: 'place', short: 'Greece', title: 'We’re going to Greece!', intro: 'Seven nights on Skopelos, the island where Mamma Mia! was filmed.',
    plans: ['A private Greek villa with a swimming pool overlooking the sea.', 'Visiting the original Mamma Mia! filming locations, including the wedding chapel at Agios Ioannis Kastri and Kastani Beach.', 'A private boat excursion on the Aegean Sea.', 'Discovering beautiful Greek villages and enjoying time together as a family.', 'Celebrating Anna’s high school graduation before she begins at Liberty University in August 2027.'], photos: ['harbour', 'chapel', 'beach', 'skiathos', 'village', 'villa'] },
  { kind: 'letter', photos: ['harbour'], title: 'Mamma Mia!', subtitle: 'Here We Go Again!', trip: 'Our Greek Summer', destinations: 'London • Skiathos • Skopelos', period: 'Summer 2027', occasion: 'Christmas 2026 · Anna’s Graduation 2027', recipients: 'Rachel & Anna',
    letter: ['Rachel & Anna,', 'With Anna graduating and preparing to leave for college, I wanted us to have a special summer together as a family.', 'I thought it would be fun for us to explore somewhere new, spend time together and celebrate this exciting chapter in Anna’s life.', 'So get your passports ready. We are going to London and Greece!', 'I love you both, and I cannot wait to experience this with you.', 'Merry Christmas!'], signoff: 'Love,', signature: 'James & Dad' }
];
