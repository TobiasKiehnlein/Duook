// Which icon and which category an item gets, judged by its name. German and English names live in
// one table and are always searched together, so it does not matter which language Mealie is filled in.

export type Category =
  | 'produce' | 'dairy' | 'bakery' | 'grains' | 'condiments' | 'spices' | 'canned' | 'meat' | 'fish'
  | 'drinks' | 'alcohol' | 'sweets' | 'snacks' | 'frozen' | 'household';

const ROWS: [names: string, icon: string, category: Category][] = [
  ['apfel apple', 'red-apple', 'produce'],
  ['birne pear', 'pear', 'produce'],
  ['banane banana', 'banana', 'produce'],
  ['orange apfelsine mandarine clementine tangerine', 'tangerine', 'produce'],
  ['zitrone lemon', 'lemon', 'produce'],
  ['limette lime', 'lime', 'produce'],
  ['traube weintraube grape', 'grapes', 'produce'],
  ['erdbeere himbeere strawberry raspberry', 'strawberry', 'produce'],
  ['heidelbeere blaubeere brombeere beere blueberry berry', 'blueberries', 'produce'],
  ['kirsche cherry', 'cherries', 'produce'],
  ['pfirsich nektarine aprikose pflaume zwetschge peach apricot plum', 'peach', 'produce'],
  ['melone wassermelone melon watermelon', 'watermelon', 'produce'],
  ['ananas pineapple', 'pineapple', 'produce'],
  ['mango', 'mango', 'produce'],
  ['kiwi', 'kiwi-fruit', 'produce'],
  ['kokosnuss coconut', 'coconut', 'produce'],
  ['avocado', 'avocado', 'produce'],
  ['tomate cherrytomate tomato', 'tomato', 'produce'],
  ['kartoffel potato', 'potato', 'produce'],
  ['süßkartoffel', 'roasted-sweet-potato', 'produce'],
  ['karotte möhre mohrrübe carrot', 'carrot', 'produce'],
  ['zwiebel schalotte lauch porree onion shallot leek scallion', 'onion', 'produce'],
  ['knoblauch garlic', 'garlic', 'produce'],
  ['gurke cucumber', 'cucumber', 'produce'],
  ['zucchini courgette', 'zucchini', 'produce'],
  ['aubergine eggplant', 'eggplant', 'produce'],
  ['paprika', 'bell-pepper', 'produce'],
  ['chili chilischote peperoni jalapeno', 'hot-pepper', 'produce'],
  ['mais corn', 'ear-of-corn', 'produce'],
  ['salat rucola spinat mangold kohl wirsing lettuce spinach cabbage kale', 'leafy-green', 'produce'],
  ['brokkoli broccoli blumenkohl cauliflower', 'broccoli', 'produce'],
  ['pilz champignon pfifferling mushroom', 'brown-mushroom', 'produce'],
  ['erbse zuckerschote pea', 'pea-pod', 'produce'],
  ['ingwer ginger', 'ginger-root', 'produce'],
  ['kräuter petersilie basilikum schnittlauch dill koriander minze thymian rosmarin herbs parsley basil chives cilantro mint thyme rosemary', 'herb', 'produce'],
  ['nuss walnuss haselnuss mandel cashew walnusskern nut walnut hazelnut almond', 'chestnut', 'produce'],
  ['erdnuss peanut', 'peanuts', 'produce'],
  ['olive', 'olive', 'produce'],
  ['kürbis pumpkin squash', 'jack-o-lantern', 'produce'],
  ['gemüse kraut sauerkraut kohlrabi sellerie chicorée endivie frisée pak choi vegetable', 'leafy-green', 'produce'],
  ['obst fruit rosine', 'grapes', 'produce'],
  ['kerne samen sesam pinienkerne seeds', 'sheaf-of-rice', 'grains'],

  ['milch milk', 'glass-of-milk', 'dairy'],
  ['hafermilch sojamilch mandelmilch haferdrink', 'beverage-box', 'dairy'],
  ['butter margarine', 'butter', 'dairy'],
  ['käse gouda emmentaler mozzarella parmesan feta gorgonzola camembert cheese', 'cheese-wedge', 'dairy'],
  ['ei eier eigelb eiweiß egg', 'egg', 'dairy'],
  ['tofu', 'tofu', 'dairy'],
  ['joghurt jogurt quark skyr yogurt yoghurt', 'yogurt', 'dairy'],
  ['sahne schmand mascarpone ricotta cream', 'cream', 'dairy'],

  ['brot toast bread', 'bread', 'bakery'],
  ['brötchen semmel baguette roll', 'baguette-bread', 'bakery'],
  ['croissant', 'croissant', 'bakery'],
  ['brezel breze pretzel', 'pretzel', 'bakery'],
  ['bagel', 'bagel', 'bakery'],
  ['kuchen torte biskuit löffelbiskuit cake', 'shortcake', 'bakery'],
  ['tortilla wrap fladenbrot pita flatbread', 'flatbread', 'bakery'],
  ['waffel waffle', 'waffle', 'bakery'],
  ['pfannkuchen pancake', 'pancakes', 'bakery'],

  ['mehl stärke speisestärke teig semmelbrösel flour dough', 'flour', 'grains'],
  ['zucker sugar', 'sugar', 'grains'],
  ['nudel pasta spaghetti penne fusilli tagliatelle makkaroni lasagne gnocchi schupfnudel noodle', 'spaghetti', 'grains'],
  ['reis risotto rice', 'cooked-rice', 'grains'],
  ['haferflocken müsli cornflakes oats muesli cereal', 'bowl-with-spoon', 'grains'],
  ['linse kichererbse bohne lentil chickpea bean', 'beans', 'grains'],
  ['couscous bulgur quinoa hirse grieß', 'sheaf-of-rice', 'grains'],
  ['hefe backpulver natron gelatine yeast', 'jar', 'grains'],

  ['öl olivenöl rapsöl sonnenblumenöl sesamöl walnussöl kürbiskernöl kokosöl bratöl oil', 'olive-oil', 'condiments'],
  ['essig balsamico vinegar', 'vinegar', 'condiments'],
  ['senf ketchup mayonnaise mayo sauce soße pesto tabasco sriracha maggi tahini mustard', 'mayonnaise', 'condiments'],
  ['honig sirup honey syrup', 'honey-pot', 'condiments'],
  ['marmelade konfitüre aufstrich nutella jam', 'jar', 'condiments'],
  ['brühe fond stock broth', 'pot-of-food', 'condiments'],

  ['salz pfeffer salt pepper', 'salt', 'spices'],
  ['gewürz pulver zimt muskat muskatnuss kümmel lorbeer lorbeerblatt majoran oregano kerbel safran vanille kurkuma spice cinnamon cumin nutmeg', 'salt', 'spices'],

  ['dose konserve tomatenmark canned', 'canned-food', 'canned'],
  ['kokosmilch', 'coconut', 'canned'],
  ['thunfisch tuna', 'tuna', 'canned'],

  ['fleisch braten filet leber rind steak schwein lamm gulasch schnitzel hack hackfleisch gehacktes meat beef pork lamb mince', 'cut-of-meat', 'meat'],
  ['hähnchen hähnchenbrust hähnchenbrustfilet huhn hühnchen pute geflügel chicken turkey poultry', 'poultry-leg', 'meat'],
  ['speck speckwürfel bacon', 'bacon', 'meat'],
  ['wurst würstchen salami wiener lyoner mortadella sausage', 'sausage', 'meat'],
  ['schinken ham', 'ham', 'meat'],

  ['fisch forelle kabeljau wels sardelle fish', 'fish', 'fish'],
  ['muschel auster meeresfrüchte oyster mussel', 'oyster', 'fish'],
  ['lachs salmon', 'salmon', 'fish'],
  ['garnele krabbe scampi shrimp prawn', 'shrimp', 'fish'],

  ['wasser sprudel water', 'water', 'drinks'],
  ['saft juice', 'beverage-box', 'drinks'],
  ['kaffee espresso coffee', 'hot-beverage', 'drinks'],
  ['tee tea', 'teacup-without-handle', 'drinks'],
  ['cola limo limonade eistee soda', 'cup-with-straw', 'drinks'],

  ['bier beer', 'beer-mug', 'alcohol'],
  ['wein wine', 'wine-glass', 'alcohol'],
  ['sekt prosecco champagner', 'bottle-with-popping-cork', 'alcohol'],
  ['schnaps rum gin wodka whisky likör', 'tumbler-glass', 'alcohol'],

  ['schokolade chocolate', 'chocolate-bar', 'sweets'],
  ['keks plätzchen cookie', 'cookie', 'sweets'],
  ['bonbon gummibärchen süßigkeiten candy', 'candy', 'sweets'],
  ['chips popcorn', 'popcorn', 'snacks'],
  ['eis eiscreme vanilleeis', 'soft-ice-cream', 'frozen'],
  ['eiswürfel', 'ice', 'frozen'],
  ['pizza', 'pizza', 'frozen'],
  ['pommes fries', 'french-fries', 'frozen'],

  ['toilettenpapier klopapier küchenrolle küchenpapier taschentücher', 'roll-of-paper', 'household'],
  ['seife soap', 'soap', 'household'],
  ['spülmittel spüli schwamm sponge', 'sponge', 'household'],
  ['waschmittel weichspüler detergent', 'basket', 'household'],
  ['shampoo duschgel spülung lotion bodylotion sonnencreme', 'lotion-bottle', 'household'],
  ['zahnpasta zahnbürste toothpaste toothbrush', 'toothbrush', 'household'],
  ['rasierer rasierklingen razor', 'razor', 'household'],
  ['müllbeutel müllsack', 'wastebasket', 'household'],
  ['putzmittel reiniger cleaner', 'bucket', 'household'],
  ['batterie battery', 'battery', 'household'],
  ['glühbirne leuchtmittel', 'light-bulb', 'household'],
  ['kerze teelicht candle', 'candle', 'household'],
  ['pflaster', 'adhesive-bandage', 'household'],
  ['tablette medikament ibuprofen pill', 'pill', 'household'],
  ['katzenfutter hundefutter', 'paw-prints', 'household'],
];

/** Lower case, no accents, ß as ss, only letters and single spaces. */
export const normalize = (s: string) =>
  s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]+/g, ' ').trim();

const TABLE = new Map<string, { icon: string; category: Category }>();
for (const [names, icon, category] of ROWS) {
  // rows hold single words only; names of several words are listed below
  for (const name of names.split(' ')) TABLE.set(normalize(name), { icon, category });
}
for (const [phrase, icon, category] of [
  ['passierte tomaten', 'canned-food', 'canned'], ['toilet paper', 'roll-of-paper', 'household'], ['ice cream', 'soft-ice-cream', 'frozen'],
  ['creme fraiche', 'cream', 'dairy'], ['baking powder', 'jar', 'grains'],
] as [string, string, Category][]) TABLE.set(normalize(phrase), { icon, category });

const KEYS = [...TABLE.keys()].filter(k => k.length >= 3).sort((a, b) => b.length - a.length);
const ENDINGS = ['', 'nen', 'en', 'er', 'n', 'e', 's'];

function matchWord(word: string, raw: string) {
  for (const ending of ENDINGS) {
    if (ending && !word.endsWith(ending)) continue;
    const stem = ending ? word.slice(0, -ending.length) : word;
    const hit = TABLE.get(stem);
    if (hit) return hit;
  }
  // German compounds name the thing at the end: Cherrytomate, Rinderhack, Vollkornbrot
  if (word.endsWith('ol') && raw.endsWith('öl')) return TABLE.get('ol');
  for (const ending of ENDINGS) {
    if (ending && !word.endsWith(ending)) continue;
    const stem = ending ? word.slice(0, -ending.length) : word;
    const key = KEYS.find(k => stem.length > k.length && stem.endsWith(k));
    if (key) return TABLE.get(key)!;
  }
}

/** Icon and category for an item name, or undefined when nothing fits (the UI then shows a letter). */
export function lookup(name: string) {
  const clean = normalize(name);
  const whole = TABLE.get(clean);
  if (whole) return whole;
  const words = clean.split(' ').filter(Boolean);
  const raw = name.toLowerCase().trim();
  // the last word is usually the noun ("Mini Mozzarella", "Rote Linsen"); earlier words are tried after it
  for (const word of words.reverse()) {
    const hit = matchWord(word, raw);
    if (hit) return hit;
  }
}

export const tableIcons = () => [...new Set([...TABLE.values()].map(v => v.icon))];
