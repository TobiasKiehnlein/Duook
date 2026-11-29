// An invented household for the screenshots: what a Mealie would answer, in English and with nobody's real
// shopping in it. scripts/screenshots.mjs feeds these answers to the app instead of asking a Mealie.

const STAMP = '2026-01-10T09:00:00Z';
const page = items => ({ page: 1, per_page: -1, total: items.length, total_pages: 1, items });

const labels = Object.fromEntries([
  ['produce', 'Fruit & vegetables', '#5AC576'], ['bakery', 'Bakery', '#B18C45'], ['dairy', 'Dairy', '#8FB9F7'], ['pantry', 'Pasta & rice', '#AAA95C'],
  ['oils', 'Oil & vinegar', '#8F9133'], ['drinks', 'Drinks', '#03B2C5'], ['sweets', 'Sweets', '#E96CAD'], ['household', 'Household', '#787BD2'],
].map(([id, name, color]) => [id, { id, name, color, groupId: 'home' }]));

const units = Object.fromEntries([
  ['g', 'gram', 'grams', 'g'], ['kg', 'kilogram', 'kilograms', 'kg'], ['l', 'litre', 'litres', 'l'],
  ['clove', 'clove', 'cloves', ''], ['bar', 'bar', 'bars', ''], ['pot', 'pot', 'pots', ''],
].map(([id, name, pluralName, abbreviation]) => [id, { id, name, pluralName, abbreviation, pluralAbbreviation: '', useAbbreviation: !!abbreviation, fraction: true, aliases: [], description: '', extras: {}, standardQuantity: null, standardUnit: null }]));

const foods = Object.fromEntries([
  ['Apple', 'Apples', 'produce'], ['Banana', 'Bananas', 'produce'], ['Tomato', 'Tomatoes', 'produce'], ['Onion', 'Onions', 'produce'], ['Garlic', null, 'produce'],
  ['Potato', 'Potatoes', 'produce'], ['Carrot', 'Carrots', 'produce'], ['Lemon', 'Lemons', 'produce'], ['Avocado', 'Avocados', 'produce'], ['Cucumber', 'Cucumbers', 'produce'],
  ['Butter', null, 'dairy'], ['Yoghurt', null, 'dairy'], ['Parmesan', null, 'dairy'], ['Egg', 'Eggs', 'dairy'], ['Milk', null, 'dairy'], ['Oat milk', null, 'dairy'],
  ['Buttermilk', null, 'dairy'], ['Almond milk', null, 'dairy'], ['Coconut milk', null, 'pantry'], ['Olive oil', null, 'oils'], ['Spaghetti', null, 'pantry'],
  ['Rice', null, 'pantry'], ['Flour', null, 'pantry'], ['Sugar', null, 'pantry'], ['Chocolate', null, 'sweets'], ['Bread roll', 'Bread rolls', 'bakery'],
  ['Orange juice', null, 'drinks'], ['Coffee', null, 'drinks'],
].map(([name, pluralName, label]) => [name, { id: `food-${name}`, name, pluralName, description: '', extras: {}, labelId: label, label: labels[label], aliases: [], substitutions: [], householdsWithIngredientFood: [], recipeCount: 0 }]));

/** One entry: [what, quantity, unit, note, checked]. `what` is a food's name, or { text, label } for free text. */
const entry = (listId, [what, quantity = 0, unit = null, note = '', checked = false], index) => {
  const food = typeof what === 'string' ? foods[what] : null, label = food ? null : labels[what.label] ?? null;
  return {
    id: `${listId}-${index}`, shoppingListId: listId, checked, position: index, quantity, unitId: unit, unit: units[unit] ?? null,
    foodId: food?.id ?? null, food, labelId: label?.id ?? null, label, note: food ? note : what.text, display: '', extras: {}, recipeReferences: [],
    createdAt: STAMP, updatedAt: new Date(Date.parse(STAMP) - index * 60000).toISOString(),
  };
};
const list = (id, name, entries) => ({
  id, name, groupId: 'home', householdId: 'home', userId: 'alex', extras: {}, createdAt: STAMP, updatedAt: STAMP, recipeReferences: [],
  labelSettings: Object.values(labels).map((label, position) => ({ id: `${id}-${label.id}`, shoppingListId: id, labelId: label.id, position, label })),
  listItems: entries.map((e, index) => entry(id, e, index)),
});

const lists = [
  list('weekly', 'Weekly shop', [
    ['Apple', 6], ['Banana'], ['Tomato', 500, 'g', 'ripe'], ['Onion', 3], ['Garlic', 1, 'clove'], ['Potato', 1.5, 'kg'],
    ['Bread roll', 4], ['Butter', 250, 'g'], ['Yoghurt', 2, 'pot'], ['Parmesan', 0, null, 'in one piece'], ['Egg', 6],
    ['Spaghetti', 500, 'g'], ['Olive oil'], ['Orange juice', 1, 'l'], ['Chocolate', 2, 'bar', 'dark'],
    [{ text: 'Dish soap', label: 'household' }], [{ text: 'Wrapping paper, red' }, 2],
    ['Flour', 0, null, '', true], ['Sugar', 0, null, '', true], ['Coffee', 0, null, '', true], ['Rice', 0, null, '', true],
  ]),
  list('hardware', 'Hardware store', [[{ text: 'Wood screws, 4 x 40' }, 50], [{ text: 'Wall plugs' }, 20], [{ text: 'Sandpaper, fine' }], [{ text: 'Masking tape' }, 0, null, '', true]]),
  list('party', 'Birthday party', [['Lemon', 4], ['Avocado', 3], ['Cucumber', 2], ['Oat milk', 1, 'l'], [{ text: 'Candles' }], [{ text: 'Napkins' }]]),
];

const self = { id: 'alex', username: 'alex', fullName: 'Alex Example', email: 'alex@example.org', group: 'Home', household: 'Home', groupId: 'home', householdId: 'home', admin: false, canOrganize: true, canManage: false, canInvite: false, authMethod: 'Mealie', tokens: [] };

/** What Mealie would answer to a GET on this path, or undefined for an unknown one. */
export function answer(path) {
  const one = /^\/api\/households\/shopping\/lists\/([^/?]+)/.exec(path);
  if (one) return lists.find(l => l.id === one[1]);
  if (path.startsWith('/api/households/shopping/lists')) return page(lists.map(({ listItems, ...summary }) => summary));
  if (path.startsWith('/api/foods')) return page(Object.values(foods));
  if (path.startsWith('/api/units')) return page(Object.values(units));
  if (path.startsWith('/api/groups/labels')) return page(Object.values(labels));
  if (path.startsWith('/api/users/self')) return self;
  if (path.startsWith('/api/app/about')) return { production: true, version: 'v3.31.0', demoStatus: false, allowSignup: false, enableOidc: false };
  return undefined;
}
