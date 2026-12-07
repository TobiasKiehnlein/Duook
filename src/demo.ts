// An invented household: what a Mealie would answer, with nobody's real shopping in it.
// It stands in for Mealie in two places: scripts/screenshots.mjs feeds its answers to the app for the pictures,
// and the public demo (built with `--mode demo`) runs on it in the browser, where it also takes changes and
// keeps them on the device. Plain enough to be read by Node as it is.
type Row = Record<string, any>;

// The household is written in English. A visitor whose app speaks German gets it in German; whatever has no
// entry here (Butter, Parmesan, Spaghetti) is the same word in both.
const GERMAN: Record<string, string> = {
  'Fruit & vegetables': 'Obst & Gemüse', Bakery: 'Backwaren', Dairy: 'Milchprodukte', 'Pasta & rice': 'Nudeln & Reis',
  'Oil & vinegar': 'Essig & Öl', Drinks: 'Getränke', Sweets: 'Süßigkeiten', Household: 'Haushalt',
  gram: 'Gramm', grams: 'Gramm', kilogram: 'Kilogramm', kilograms: 'Kilogramm', litre: 'Liter', litres: 'Liter',
  clove: 'Zehe', cloves: 'Zehen', bar: 'Tafel', bars: 'Tafeln', pot: 'Becher', pots: 'Becher',
  Apple: 'Apfel', Apples: 'Äpfel', Banana: 'Banane', Bananas: 'Bananen', Tomato: 'Tomate', Tomatoes: 'Tomaten', Onion: 'Zwiebel', Onions: 'Zwiebeln',
  Garlic: 'Knoblauch', Potato: 'Kartoffel', Potatoes: 'Kartoffeln', Carrot: 'Karotte', Carrots: 'Karotten', Lemon: 'Zitrone', Lemons: 'Zitronen',
  Cucumber: 'Gurke', Cucumbers: 'Gurken', Yoghurt: 'Joghurt', Egg: 'Ei', Eggs: 'Eier', Milk: 'Milch', 'Oat milk': 'Hafermilch',
  Buttermilk: 'Buttermilch', 'Almond milk': 'Mandelmilch', 'Coconut milk': 'Kokosmilch', 'Olive oil': 'Olivenöl', Rice: 'Reis', Flour: 'Mehl',
  Sugar: 'Zucker', Chocolate: 'Schokolade', 'Bread roll': 'Brötchen', 'Bread rolls': 'Brötchen', 'Orange juice': 'Orangensaft', Coffee: 'Kaffee',
  ripe: 'reif', 'in one piece': 'am Stück', dark: 'zartbitter',
  'Dish soap': 'Spülmittel', 'Wrapping paper, red': 'Geschenkpapier, rot', 'Wood screws, 4 x 40': 'Holzschrauben, 4 x 40', 'Wall plugs': 'Dübel',
  'Sandpaper, fine': 'Schleifpapier, fein', 'Masking tape': 'Malerkrepp', Candles: 'Kerzen', Napkins: 'Servietten',
  'Weekly shop': 'Wocheneinkauf', 'Hardware store': 'Baumarkt', 'Birthday party': 'Geburtstagsfeier',
  'Alex Example': 'Alex Beispiel', Home: 'Zuhause',
};

const STAMP = '2026-01-10T09:00:00Z';

/** The household as it starts out, in English or in German. Ids are the same in both. */
function invent(german: boolean) {
  const say = <T extends string | null>(text: T) => (german && text && GERMAN[text]) || text;

  const labels: Record<string, Row> = Object.fromEntries([
    ['produce', 'Fruit & vegetables', '#5AC576'], ['bakery', 'Bakery', '#B18C45'], ['dairy', 'Dairy', '#8FB9F7'], ['pantry', 'Pasta & rice', '#AAA95C'],
    ['oils', 'Oil & vinegar', '#8F9133'], ['drinks', 'Drinks', '#03B2C5'], ['sweets', 'Sweets', '#E96CAD'], ['household', 'Household', '#787BD2'],
  ].map(([id, name, color]) => [id as string, { id, name: say(name!), color, groupId: 'home' }]));

  const units: Record<string, Row> = Object.fromEntries([
    ['g', 'gram', 'grams', 'g'], ['kg', 'kilogram', 'kilograms', 'kg'], ['l', 'litre', 'litres', 'l'],
    ['clove', 'clove', 'cloves', ''], ['bar', 'bar', 'bars', ''], ['pot', 'pot', 'pots', ''],
  ].map(([id, name, pluralName, abbreviation]) => [id as string, { id, name: say(name!), pluralName: say(pluralName!), abbreviation, pluralAbbreviation: '', useAbbreviation: !!abbreviation, fraction: true, aliases: [], description: '', extras: {}, standardQuantity: null, standardUnit: null }]));

  const foods: Record<string, Row> = Object.fromEntries(([
    ['Apple', 'Apples', 'produce'], ['Banana', 'Bananas', 'produce'], ['Tomato', 'Tomatoes', 'produce'], ['Onion', 'Onions', 'produce'], ['Garlic', null, 'produce'],
    ['Potato', 'Potatoes', 'produce'], ['Carrot', 'Carrots', 'produce'], ['Lemon', 'Lemons', 'produce'], ['Avocado', 'Avocados', 'produce'], ['Cucumber', 'Cucumbers', 'produce'],
    ['Butter', null, 'dairy'], ['Yoghurt', null, 'dairy'], ['Parmesan', null, 'dairy'], ['Egg', 'Eggs', 'dairy'], ['Milk', null, 'dairy'], ['Oat milk', null, 'dairy'],
    ['Buttermilk', null, 'dairy'], ['Almond milk', null, 'dairy'], ['Coconut milk', null, 'pantry'], ['Olive oil', null, 'oils'], ['Spaghetti', null, 'pantry'],
    ['Rice', null, 'pantry'], ['Flour', null, 'pantry'], ['Sugar', null, 'pantry'], ['Chocolate', null, 'sweets'], ['Bread roll', 'Bread rolls', 'bakery'],
    ['Orange juice', null, 'drinks'], ['Coffee', null, 'drinks'],
  ] as [string, string | null, string][]).map(([name, pluralName, label]) => [`food-${name}`, { id: `food-${name}`, name: say(name), pluralName: say(pluralName), description: '', extras: {}, labelId: label, aliases: [], substitutions: [], householdsWithIngredientFood: [], recipeCount: 0 }]));

  /** One entry: [what, quantity, unit, note, checked]. `what` is a food's name, or { text, label } for free text. */
  const entry = (listId: string, [what, quantity = 0, unit = null, note = '', checked = false]: any[], index: number): Row => ({
    id: `${listId}-${index}`, shoppingListId: listId, checked, position: index, quantity, unitId: unit,
    foodId: typeof what === 'string' ? `food-${what}` : null, labelId: typeof what === 'string' ? null : what.label ?? null,
    note: say(typeof what === 'string' ? note : what.text), display: '', recipeReferences: [],
    // the two of the household took turns over the last days (the format is that of src/history.ts)
    extras: { duook_log: JSON.stringify([
      [Math.floor(Date.now() / 1000) - (index * 5 + 3) * 3600, index % 3 ? 'Alex' : 'Sam', 'add'],
      ...(checked ? [[Math.floor(Date.now() / 1000) - (index + 1) * 1800, index % 2 ? 'Alex' : 'Sam', 'check']] : []),
    ]) },
    createdAt: STAMP, updatedAt: new Date(Date.parse(STAMP) - index * 60000).toISOString(),
  });
  const list = (id: string, name: string, entries: any[][]): Row => ({
    id, name: say(name), groupId: 'home', householdId: 'home', userId: 'alex', extras: {}, createdAt: STAMP, updatedAt: STAMP, recipeReferences: [],
    labelSettings: Object.values(labels).map((label, position) => ({ id: `${id}-${label.id}`, shoppingListId: id, labelId: label.id, position, label })),
    listItems: entries.map((e, index) => entry(id, e, index)),
  });
  const lists: Row[] = [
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

  const self = { id: 'alex', username: 'alex', fullName: say('Alex Example'), email: 'alex@example.org', group: say('Home'), household: say('Home'), groupId: 'home', householdId: 'home', admin: false, canOrganize: true, canManage: false, canInvite: false, authMethod: 'Mealie', tokens: [] };
  return { german, labels, units, foods, lists, self };
}

// The demo keeps what a visitor changed, in their browser only. (Node, taking the screenshots, has no such storage.)
const KEPT = 'duook.demo', store = typeof localStorage === 'undefined' ? null : localStorage;
let home: ReturnType<typeof invent> | undefined;
/** The household: the one kept on this device in the language it was made in, otherwise a new one in the app's language. */
function household(german: boolean, keep: boolean) {
  if (home) return home;
  let kept: { german: boolean; lists: Row[]; foods: Record<string, Row>; labels?: Record<string, Row> } | null = null;
  try { kept = JSON.parse((keep && store?.getItem(KEPT)) || 'null'); } catch { /* start over */ }
  home = invent(kept?.german ?? german);
  if (kept?.lists && kept.foods) Object.assign(home, { lists: kept.lists, foods: kept.foods, labels: kept.labels ?? home.labels });
  return home;
}

const page = (items: Row[]) => ({ page: 1, per_page: -1, total: items.length, total_pages: 1, items });

/**
 * What Mealie would answer on this path: the body of a 200, or nothing for a 404. A write changes the household.
 * `german` decides the language of a household made by this call; one that exists keeps its own.
 * Unlike Mealie it never merges a new entry into an existing one.
 * Without `keep` the household is neither read from the device nor kept on it: it is the invented one, and gone with the page.
 */
export function answer(path: string, method = 'GET', body?: Row, german = false, keep = true): unknown {
  const { labels, units, foods, lists, self } = household(german, keep), all = home!;
  // entries and foods are kept with the ids of what they refer to; Mealie answers with the things themselves
  const food = (f?: Row | null) => f && { ...f, label: labels[f.labelId] ?? null };
  const item = (i: Row) => ({ ...i, food: food(foods[i.foodId]) ?? null, unit: units[i.unitId] ?? null, label: labels[i.labelId] ?? null });
  const whole = (l: Row) => ({ ...l, listItems: l.listItems.map(item) });

  // a food's id here can hold a space, which arrives encoded in the path
  const [, kind, id] = /^\/api\/(?:households\/shopping\/)?(lists|items|foods|units|groups\/labels|users\/self|app\/about)(?:\/([^/?]+))?/.exec(decodeURIComponent(path)) ?? [];
  const list = lists.find(l => (kind === 'items' ? l.listItems.some((i: Row) => i.id === id) || l.id === body?.shoppingListId : l.id === id));
  if (method !== 'GET') {
    const now = new Date().toISOString();
    let result: unknown;
    if (kind === 'items' && list) {
      const { food: _f, unit: _u, label: _l, ...plain } = { ...body, id: id ?? body?.id ?? crypto.randomUUID() } as Row;
      const before = list.listItems.length, known = list.listItems.some((i: Row) => i.id === plain.id);
      list.listItems = list.listItems.filter((i: Row) => i.id !== plain.id);
      if (method === 'DELETE') result = before > list.listItems.length ? { message: 'deleted' } : undefined;
      else if (method === 'POST' || known) {
        list.listItems.push({ createdAt: now, updatedAt: now, ...plain });
        result = { createdItems: method === 'POST' ? [item(plain)] : [], updatedItems: method === 'PUT' ? [item(plain)] : [], deletedItems: [] };
      }
      if (result) list.updatedAt = now;
    } else if (kind === 'foods' && id && foods[id]) result = food(foods[id] = { ...foods[id], ...body, id });
    else if (kind === 'lists' && list && path.endsWith('/label-settings')) {
      const place = new Map((body as unknown as Row[]).map(s => [s.id, s.position]));
      list.labelSettings = list.labelSettings.map((s: Row) => ({ ...s, position: place.get(s.id) ?? s.position })).sort((x: Row, y: Row) => x.position - y.position);
      result = whole(list);
    } else if (kind === 'groups/labels' && method === 'POST') {
      // as Mealie does: the new label joins every list, at the end of its order
      const made: Row = { id: crypto.randomUUID(), name: body?.name ?? '', color: body?.color ?? '#959595', groupId: 'home' };
      labels[made.id] = made;
      for (const l of lists) l.labelSettings.push({ id: `${l.id}-${made.id}`, shoppingListId: l.id, labelId: made.id, position: l.labelSettings.length, label: made });
      result = made;
    } else if (kind === 'groups/labels' && id && labels[id]) {
      // lists carry their labels along; entries and foods name them by id and lose a deleted one
      const made = method === 'DELETE' ? null : Object.assign(labels[id], { name: body?.name, color: body?.color });
      if (!made) delete labels[id];
      for (const l of lists) {
        l.labelSettings = l.labelSettings.filter((s: Row) => made || s.labelId !== id).map((s: Row) => (s.labelId === id ? { ...s, label: made } : s));
        if (!made) for (const i of l.listItems) if (i.labelId === id) i.labelId = null;
      }
      if (!made) for (const f of Object.values(foods)) if (f.labelId === id) f.labelId = null;
      result = made ?? { message: 'deleted' };
    } else if (kind === 'lists' && !id && method === 'POST') {
      const made: Row = { id: crypto.randomUUID(), name: body?.name ?? '', groupId: 'home', householdId: 'home', userId: 'alex', extras: {}, createdAt: now, updatedAt: now, recipeReferences: [], listItems: [] };
      made.labelSettings = Object.values(labels).map((label, position) => ({ id: `${made.id}-${label.id}`, shoppingListId: made.id, labelId: label.id, position, label }));
      lists.push(made);
      result = whole(made);
    } else if (kind === 'lists' && list && method === 'DELETE') { lists.splice(lists.indexOf(list), 1); result = whole(list); }
    else if (kind === 'lists' && list) { list.name = body?.name ?? list.name; list.extras = body?.extras ?? {}; list.updatedAt = now; result = whole(list); }
    if (result && keep) store?.setItem(KEPT, JSON.stringify({ german: all.german, lists, foods, labels }));
    return result;
  }
  if (kind === 'lists') return id ? list && whole(list) : page(lists.map(({ listItems: _, ...summary }) => summary));
  if (kind === 'items') return list?.listItems.filter((i: Row) => i.id === id).map(item)[0];
  if (kind === 'foods') return page(Object.values(foods).map(f => food(f)!));
  if (kind === 'units') return page(Object.values(units));
  if (kind === 'groups/labels') return page(Object.values(labels));
  if (kind === 'users/self') return self;
  if (kind === 'app/about') return { production: true, version: 'v3.31.0', demoStatus: false, allowSignup: false, enableOidc: false };
  return undefined;
}
