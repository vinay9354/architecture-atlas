/** A small Bloom filter that remembers its words too, so that it can show when the filter is wrong. */

export const LIMITS = {bits: [16, 96], hashes: [1, 8]} as const;
export const MAX_WORDS = 30;

export interface Input {
  bits: number;
  hashes: number;
  words: readonly string[];
}
export const DEFAULTS: Input = {bits: 32, hashes: 3, words: ['ana', 'ben', 'carla']};

export const SAMPLES: readonly string[] = [
  'ana',
  'ben',
  'carla',
  'david',
  'elif',
  'farid',
  'grace',
  'hugo',
  'ines',
  'jonas',
  'keiko',
  'liam',
  'mina',
  'noah',
  'olga',
  'pablo',
  'quinn',
  'rosa',
  'sami',
  'tara',
];

export const clean = (word: string): string => word.trim().toLowerCase().slice(0, 16);

/** FNV-1a over the text, then the mixing step of MurmurHash3, so that similar words land far apart. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** The bit that each hash function picks for a word. Two functions may pick the same bit. */
export const positions = (word: string, {bits, hashes}: Pick<Input, 'bits' | 'hashes'>): number[] =>
  Array.from({length: hashes}, (_, i) => hash(`${i}:${word}`) % bits);

/** For each bit: is it 1? */
export function fill(input: Input): boolean[] {
  const array = Array<boolean>(input.bits).fill(false);
  for (const word of input.words) for (const position of positions(word, input)) array[position] = true;
  return array;
}

export function add(input: Input, typed: string): Input {
  const word = clean(typed);
  if (!word || input.words.includes(word) || input.words.length >= MAX_WORDS) return input;
  return {...input, words: [...input.words, word]};
}

export interface Answer {
  word: string;
  positions: number[];
  /** The first picked bit that is 0, if there is one. It proves that the word was never added. */
  zero?: number;
  maybe: boolean;
  /** What the filter itself cannot know. */
  added: boolean;
}
export function ask(input: Input, typed: string): Answer {
  const word = clean(typed);
  const array = fill(input);
  const picked = positions(word, input);
  const zero = picked.find((position) => !array[position]);
  return {word, positions: picked, zero, maybe: zero === undefined, added: input.words.includes(word)};
}

export function explain({word, zero, maybe, added}: Answer): string {
  if (!maybe) return `“${word}” was never added. Bit ${zero} is 0, and adding the word would have set it.`;
  if (added) return `“${word}” may have been added. All its bits are 1. This time that is true.`;
  return `False positive: the filter says that “${word}” may have been added, but it was not. Other words set all its bits.`;
}

/** The usual estimate for n words: (1 - e^(-kn/m))^k. */
export const expectedRate = (bits: number, hashes: number, words: number): number =>
  (1 - Math.exp((-hashes * words) / bits)) ** hashes;

/** The number of hash functions with the fewest false positives, at least 1. */
export function bestHashes(bits: number, words: number): number {
  const ideal = Math.max(1, (bits / Math.max(1, words)) * Math.LN2);
  const [low, high] = [Math.floor(ideal), Math.ceil(ideal)];
  return expectedRate(bits, low, words) <= expectedRate(bits, high, words) ? low : high;
}

export const TRIES = 2000;
/** How many of 2,000 words that were never added the filter reports by mistake. */
export function mistakes(input: Input): number {
  const array = fill(input);
  let count = 0;
  for (let i = 0; i < TRIES; i++) if (positions(`#${i}`, input).every((position) => array[position])) count++;
  return count;
}

export const PRESETS: readonly {id: string; label: string; description: string; input: Input}[] = [
  {id: 'few', label: '3 names', description: 'Plenty of room: 32 bits for 3 names.', input: DEFAULTS},
  {
    id: 'full',
    label: '10 names',
    description: 'The same 32 bits now hold 10 names. Many bits are 1.',
    input: {...DEFAULTS, words: SAMPLES.slice(0, 10)},
  },
  {
    id: 'larger',
    label: '10 names, 96 bits',
    description: 'The same 10 names in a filter three times as large.',
    input: {bits: 96, hashes: 3, words: SAMPLES.slice(0, 10)},
  },
];
