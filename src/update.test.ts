import { expect, test } from 'vitest';
import { newer } from './update';

test('a release counts as newer by its numbers, not as text', () => {
  expect(newer('0.19.0', '0.18.2')).toBe(true);
  expect(newer('v0.18.10', '0.18.9')).toBe(true);
  expect(newer('1.0.0', '0.99.99')).toBe(true);
  expect(newer('0.18.0', '0.18.0')).toBe(false);
  expect(newer('0.17.5', '0.18.0')).toBe(false);
});
