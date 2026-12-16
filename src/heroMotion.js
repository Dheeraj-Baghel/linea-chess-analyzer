export const HERO_ANGLE = .5;
const CLOCKWISE_SPEED = -.065; // radians per second, viewed from above the board
const RADIANS_PER_PIXEL = -.0035;
const REST_EPSILON = .0005;

export function heroScrollAngle(deltaY, deltaMode = 0, pageHeight = 0) {
  if (!Number.isFinite(deltaY)) return 0;
  const pixels = deltaY * (deltaMode === 1 ? 16 : deltaMode === 2 ? pageHeight : 1);
  return Math.max(-600, Math.min(600, pixels)) * RADIANS_PER_PIXEL;
}

// Keep the slow clockwise turn independent of input. Only the scroll offset
// catches up to a target, so a reverse gesture can retrace the same arc.
export function advanceHeroMotion(motion, delta) {
  const dt = Math.max(0, Math.min(.05, delta));
  const next = motion.target + (motion.offset - motion.target) * Math.exp(-14 * dt);
  motion.offset = Math.abs(motion.target - next) < REST_EPSILON ? motion.target : next;
  motion.idle += CLOCKWISE_SPEED * dt;
  return motion.idle + motion.offset;
}
