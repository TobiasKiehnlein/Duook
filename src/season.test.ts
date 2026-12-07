import { expect, test } from 'vitest';
import { easter, seasonOf } from './season';

const on = (year: number, month: number, day: number) => seasonOf(new Date(year, month - 1, day, 15));

test('Easter Sunday is found for early, late and ordinary years', () => {
  expect([2008, 2026, 2027, 2038].map(y => easter(y).toDateString())).toEqual(['Sun Mar 23 2008', 'Sun Apr 05 2026', 'Sun Mar 28 2027', 'Sun Apr 25 2038']);
});

test('each season has its weeks, and most of the year has none', () => {
  expect([on(2026, 10, 14), on(2026, 10, 15), on(2026, 10, 31), on(2026, 11, 1)]).toEqual(['', 'halloween', 'halloween', '']);
  expect([on(2026, 11, 30), on(2026, 12, 1), on(2026, 12, 26), on(2026, 12, 27)]).toEqual(['', 'christmas', 'christmas', 'winter']);
  expect([on(2027, 1, 1), on(2028, 2, 29), on(2027, 3, 1)]).toEqual(['winter', 'winter', '']);
  // Easter 2027 is 28 March
  expect([on(2027, 3, 13), on(2027, 3, 14), on(2027, 3, 29), on(2027, 3, 30), on(2027, 7, 1)]).toEqual(['', 'easter', 'easter', '', '']);
});
