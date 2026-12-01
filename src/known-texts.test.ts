import { expect, test } from 'vitest';
import { forgetTexts, learn, recall, suggest } from './known-texts';
import type { Item } from './list-model';

const text = (note: string, more: Partial<Item> = {}) => ({ note, foodId: null, labelId: null, extras: {}, updatedAt: '2026-01-01T10:00:00', ...more }) as unknown as Item;

test('category and icon of a text entry are remembered by its name, the note aside', () => {
  forgetTexts();
  learn([text('Wrapping paper, red', { labelId: 'household', extras: { duook_icon: 'gift' } })]);
  expect(recall('wrapping  PAPER')).toMatchObject({ labelId: 'household', icon: 'gift' });
  expect(recall('Wrapping')).toBeUndefined();
});

test('foods and entries without either teach nothing; the entry changed last counts', () => {
  forgetTexts();
  learn([text('Candles', { labelId: 'old', updatedAt: '2026-01-01T10:00:00' })]);
  learn([text('Candles'), text('', { foodId: 'food-1', labelId: 'x' } as Partial<Item>)]);
  expect(recall('Candles')?.labelId).toBe('old');
  learn([text('Candles', { labelId: 'new', updatedAt: '2026-02-01T10:00:00' }), text('Candles', { labelId: 'older', updatedAt: '2025-12-01T10:00:00' })]);
  expect(recall('Candles')?.labelId).toBe('new');
});

test('taking both away by hand makes the device forget the name', () => {
  forgetTexts();
  learn([text('Napkins', { labelId: 'household' })]);
  learn([text('Napkins', { updatedAt: '2026-03-01T10:00:00' })], true);
  expect(recall('Napkins')).toBeUndefined();
});

test('remembered names are offered while typing: by the start of any word, the newest first, never the typed one itself', () => {
  forgetTexts();
  learn([text('Wrapping paper', { labelId: 'a' }), text('Paper towels', { labelId: 'a' }), text('Sandpaper', { labelId: 'a' }), text('Pa', { labelId: 'a' })]);
  expect(suggest('pa').map(s => s.name)).toEqual(['Paper towels', 'Wrapping paper']);
  expect(suggest('paper towels')).toEqual([]);
  expect(suggest('')).toEqual([]);
});
