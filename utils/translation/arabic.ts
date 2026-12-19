const PARTICLES = new Set(
  'في على من إلى عن مع أن إن لا لم لن ما قد لقد كان كانت هذا هذه ذلك تلك التي الذي و أو ثم بعد قبل'.split(' '),
);

/** True when the text has only small linking words, such as "in" or "on". */
export function isOnlyParticles(text: string): boolean {
  return text.split(/\s+/).every((word) => PARTICLES.has(word));
}
