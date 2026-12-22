// Makes the "photo" icon pack: one generated, cut-out photograph per icon in public/packs/photo. The pictures are made
// on this machine with FLUX.2 klein 4B (Apache 2.0) through mflux and lifted off their background with macOS's own
// subject detection (scripts/cutout.swift). Run by hand; the results are committed. Needs a Mac with Apple Silicon,
// mflux (uv tool install mflux), ImageMagick and cwebp.
//   node scripts/build-icon-pack-photo.mjs [icon ...]     without names: every icon that has no picture yet
// It can be stopped at any time and run again later: icons that have their picture are left alone. All of them take
// some hours. Icons that are no thing to photograph (faces, people, symbols, flags, shop logos) keep the drawn icon.
// One icon often stands for several things (a jar for jam and for yeast), so the subjects are kept general.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SUBJECTS = {
  'red-apple': 'a single red apple', pear: 'a single green pear', banana: 'a single curved yellow banana lying on its side', tangerine: 'a single orange fruit',
  lemon: 'a single lemon', lime: 'a single lime', grapes: 'a bunch of purple grapes', strawberry: 'a single ripe red strawberry with green leaves',
  blueberries: 'a small heap of blueberries', cherries: 'two red cherries joined at the stem', peach: 'a single peach',
  watermelon: 'a slice of watermelon', pineapple: 'a whole pineapple', mango: 'a single mango', 'kiwi-fruit': 'a kiwi fruit cut in half',
  coconut: 'a coconut broken in half', avocado: 'half an avocado with its stone', tomato: 'a single red tomato', potato: 'a single potato',
  'roasted-sweet-potato': 'a single sweet potato', carrot: 'a single carrot with green top', onion: 'a single brown onion',
  garlic: 'a single bulb of garlic', cucumber: 'a single cucumber', zucchini: 'a single green zucchini', eggplant: 'a single eggplant',
  'bell-pepper': 'a single red bell pepper', 'hot-pepper': 'a single red chili pepper', 'ear-of-corn': 'a single ear of corn',
  'leafy-green': 'a head of green lettuce', broccoli: 'a head of broccoli', 'brown-mushroom': 'a single brown champignon mushroom',
  'pea-pod': 'an open pea pod with peas', 'ginger-root': 'a piece of ginger root', herb: 'a small bunch of fresh parsley',
  chestnut: 'a small heap of mixed nuts', peanuts: 'a few peanuts in their shells', olive: 'three green olives',
  'jack-o-lantern': 'a whole orange pumpkin', 'sheaf-of-rice': 'a small wooden bowl filled with mixed seeds and grains',
  'glass-of-milk': 'a glass bottle of milk', 'beverage-box': 'an orange juice carton with a screw cap, without any text', butter: 'a block of butter',
  'cheese-wedge': 'a wedge of yellow cheese with holes', egg: 'a single brown egg', tofu: 'a block of white tofu',
  yogurt: 'an open white plastic cup filled with creamy white yogurt', cream: 'a small glass jug of cream', bread: 'a loaf of bread', 'baguette-bread': 'a baguette',
  croissant: 'a croissant', pretzel: 'a soft pretzel', bagel: 'a bagel', shortcake: 'a slice of cake', flatbread: 'a stack of tortilla wraps',
  waffle: 'a waffle', pancakes: 'a stack of pancakes', flour: 'a paper bag of flour, plain without label', sugar: 'a small bowl of white sugar cubes',
  spaghetti: 'a bundle of dry spaghetti', 'cooked-rice': 'a bowl of white rice', 'bowl-with-spoon': 'a bowl of muesli',
  beans: 'a small bowl of dried beans and lentils', jar: 'a glass jar with a lid, plain without label', 'olive-oil': 'a glass bottle of olive oil, plain without label',
  vinegar: 'a glass bottle of dark vinegar, plain without label', mayonnaise: 'a glass jar of mayonnaise, plain without label',
  'honey-pot': 'a jar of honey with a wooden dipper', 'pot-of-food': 'a cooking pot', salt: 'a salt shaker', 'canned-food': 'a tin can, plain without label',
  tuna: 'an opened round tin of tuna', 'cut-of-meat': 'a raw beef steak', 'poultry-leg': 'a single raw chicken drumstick', bacon: 'two strips of bacon',
  sausage: 'two sausages', ham: 'slices of cooked ham', fish: 'a whole raw trout, side view', oyster: 'a small pile of closed black mussels', salmon: 'a raw salmon fillet',
  shrimp: 'a single cooked shrimp', water: 'a clear plastic bottle of water, plain without label', 'hot-beverage': 'a white cup of coffee',
  'teacup-without-handle': 'a cup of green tea', 'cup-with-straw': 'a glass bottle of cola, plain without label', 'beer-mug': 'a glass mug of beer',
  'wine-glass': 'a glass of red wine', 'bottle-with-popping-cork': 'a bottle of sparkling wine, plain without label',
  'tumbler-glass': 'a tumbler glass of whisky', 'chocolate-bar': 'a bar of dark chocolate', cookie: 'a chocolate chip cookie',
  candy: 'a few colourful wrapped candies', popcorn: 'a striped box of popcorn', 'soft-ice-cream': 'an ice cream cone', ice: 'a few ice cubes',
  pizza: 'a slice of pizza', 'french-fries': 'a portion of french fries', 'roll-of-paper': 'a roll of toilet paper', soap: 'a bar of soap',
  sponge: 'a yellow kitchen sponge', basket: 'a bottle of laundry detergent, plain without label', 'lotion-bottle': 'a pump bottle of lotion, plain without label',
  toothbrush: 'a toothbrush', razor: 'a safety razor', wastebasket: 'a roll of bin bags', bucket: 'a spray bottle of cleaner, plain without label',
  battery: 'two AA batteries with a black body and a copper coloured top, lying side by side', 'light-bulb': 'a light bulb', candle: 'a white pillar candle with a burning flame', 'adhesive-bandage': 'a single beige adhesive bandage strip with a white pad in the middle, lying flat, seen from above',
  pill: 'a blister pack of pills', 'paw-prints': 'a bowl of dry pet food',
};

const here = fileURLToPath(new URL('.', import.meta.url)), out = join(here, '../public/packs/photo');
const work = mkdtempSync(join(tmpdir(), 'duook-photo-'));
mkdirSync(out, { recursive: true });
execFileSync('swiftc', ['-O', join(here, 'cutout.swift'), '-o', join(work, 'cutout')]);

// Beyond the hand-written subjects: every icon of the kinds that are things, described by its own name. The emoji set
// says which kind an icon is; the icons it does not know are the vendored ones, all of them food.
// ponytail: the name alone is a rough description, give an icon a line in SUBJECTS when its picture misses
const groups = createRequire(import.meta.url)('@iconify-json/fluent-emoji-high-contrast/metadata.json').categories;
const notThings = new Set(['Flags', 'People & Body', 'Smileys & Emotion', 'Symbols'].flatMap(g => groups[g]));
const noPhoto = /^brand-|oclock$|-thirty$|moon|button/;
// looked at and thrown away: the name alone gave no usable picture (a symbol, a scene, a word with two meanings).
// They keep the drawn icon; to try one again, give it a line in SUBJECTS.
const rejected = new Set(`admission-tickets bank artist-palette basil bookmark-tabs bookmark books boomerang bridge-at-night bullseye
  black-nib card-file-box card-index-dividers card-index carp-streamer chart-decreasing chart-increasing
  chart-increasing-with-yen cityscape-at-dusk cityscape clamp clapper-board club-suit comet construction
  control-knobs cricket-game cyclone dango curling-stone desert-island desert diamond-suit dna droplet enchilada
  dvd file-folder film-frames fireworks fishing-pole fog foggy fuel-pump hair-pick hamsa high-voltage hot-springs
  identification-card label ledger joker level-slider lasagna locked-with-pen locked long-drum love-hotel
  low-battery magic-wand magnet mate memo microbe milky-way mint mirror-ball money-with-wings motorway mount-fuji
  mouse-trap muted-speaker national-park night-with-stars nazar-amulet oden open-file-folder package
  page-facing-up page-with-curl pager party-popper performing-arts phoenix-bird piata pick ping-pong placard
  plunger postal-horn pouring-liquid ribbon ring-buoy rosette satellite-antenna satellite shooting-star shower
  sled spade-suit sparkles station sun-behind-small-cloud sunrise-over-mountains sunrise sunset tea trackball
  unlocked video-game water-wave wing worm x-ray yo-yo`.split(/\s+/));
for (const key of JSON.parse(readFileSync(join(here, '../src/icons/keys.json'), 'utf8')))
  if (!SUBJECTS[key] && !notThings.has(key) && !noPhoto.test(key) && !rejected.has(key)) SUBJECTS[key] = `a single ${key.replaceAll('-', ' ')}`;

const wanted = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(SUBJECTS).filter(k => !existsSync(join(out, `${k}.webp`)));
for (const key of wanted) {
  const raw = join(work, `${key}.png`), cut = join(work, `${key}-cut.png`), small = join(work, `${key}-128.png`);
  try {
    // a grey background: white things (flour, eggs, paper) stand out against it, and what is left of it at the edges has no colour
    execFileSync('mflux-generate-flux2', ['--model', 'Runpod/FLUX.2-klein-4B-mflux-4bit', '--base-model', 'flux2-klein-4b', '--steps', '4', '--width', '512', '--height', '512', '--seed', '7',
      '--prompt', `Studio product photograph of ${SUBJECTS[key]}, centered, the whole object fully visible with wide margin around it, on a plain uniform medium grey seamless background, soft even lighting, no text, photorealistic, sharp focus`,
      '--output', raw], { stdio: 'ignore' });
    execFileSync(join(work, 'cutout'), [raw, cut]);
    execFileSync('magick', [cut, '-background', 'none', '-gravity', 'center', '-resize', '120x120', '-extent', '128x128', small]);
    execFileSync('cwebp', ['-quiet', '-q', '82', small, '-o', join(out, `${key}.webp`)]);
    console.log(`${key} (${wanted.indexOf(key) + 1} of ${wanted.length})`);
  } catch (error) {
    console.warn(`failed: ${key}: ${String(error.message).split('\n')[0]}`);
  }
}
console.log(`raw pictures are in ${work}`);
