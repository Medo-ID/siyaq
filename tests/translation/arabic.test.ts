import { expect, it } from 'vitest';
import { isOnlyParticles } from '@/utils/translation/arabic';

it.each([
  ['على', true],
  ['لقد كان', true],
  ['على ضفة', false],
  ['ضفة', false],
])('isOnlyParticles(%s) is %s', (text, expected) => {
  expect(isOnlyParticles(text)).toBe(expected);
});
