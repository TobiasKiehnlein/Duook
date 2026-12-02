// "Milch, 1,5 l laktosefrei" → name, quantity, unit and note. Everything before the first comma is the
// name; a number right after it is the quantity, a known unit after that the unit, the rest the note.
// A number followed by something that is no unit of Mealie's reads two ways: "2 Flaschen" is a quantity with a
// note, "3-fach konzentriert" a note that starts with a number. Nothing tells them apart for sure, so both are
// given, and whoever typed it picks.

export interface UnitLike {
  id: string;
  name: string;
  pluralName?: string | null;
  abbreviation?: string | null;
  pluralAbbreviation?: string | null;
  aliases?: { name: string }[] | null;
}
export interface ParsedEntry { name: string; quantity: number; unitId: string | null; note: string }

// 1 1/2 · 1/2 · 1,5 · 1.5 · ,5 · .5 · 15
const NUMBER = /^(\d+\s+\d+\/\d+|\d+\/\d+|\d*[.,]\d+|\d+)\s*/;

function toNumber(text: string): number | null {
  const mixed = /^(\d+)\s+(\d+)\/(\d+)$/.exec(text), fraction = /^(\d+)\/(\d+)$/.exec(text);
  const value = mixed ? Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3])
    : fraction ? Number(fraction[1]) / Number(fraction[2])
    : Number(text.replace(',', '.'));
  return Number.isFinite(value) ? Math.round(value * 100) / 100 : null;
}

/** What was typed, in every way it can be read, the likelier one first. Mostly that is one. */
export function parseEntry(text: string, units: UnitLike[]): ParsedEntry[] {
  const comma = text.indexOf(',');
  const name = (comma < 0 ? text : text.slice(0, comma)).trim();
  const rest = comma < 0 ? '' : text.slice(comma + 1).trim();
  const plain: ParsedEntry = { name, quantity: 0, unitId: null, note: rest };

  const match = NUMBER.exec(rest);
  const quantity = match ? toNumber(match[1]!.trim()) : null;
  if (!match || quantity === null) return [plain];
  const after = rest.slice(match[0].length);

  // the unit is the first word after the number, compared without regard to case
  const word = /^[^\s\d]+/.exec(after)?.[0] ?? '';
  const wanted = word.toLowerCase().replace(/\.$/, '');
  const unit = wanted
    ? units.find(u => [u.name, u.pluralName, u.abbreviation, u.pluralAbbreviation, ...(u.aliases ?? []).map(a => a.name)]
        .some(n => n && n.toLowerCase().replace(/\.$/, '') === wanted))
    : undefined;
  const counted: ParsedEntry = { name, quantity, unitId: unit?.id ?? null, note: (unit ? after.slice(word.length) : after).trim() };
  // a bare number or one with a unit is a quantity; a hyphen right after the number ties it to a word ("3-fach")
  return unit || !after ? [counted] : after.startsWith('-') ? [plain, counted] : [counted, plain];
}
