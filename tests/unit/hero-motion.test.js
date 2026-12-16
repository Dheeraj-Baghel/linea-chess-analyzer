import { describe, expect, it } from 'vitest';
import { advanceHeroMotion, HERO_ANGLE, heroScrollAngle } from '../../src/heroMotion.js';

const start = (target = 0) => ({ idle: HERO_ANGLE, offset: 0, target });
const run = (motion, frames, hz = 60) => {
  let angle;
  for (let i = 0; i < frames; i++) angle = advanceHeroMotion(motion, 1 / hz);
  return angle;
};

describe('scroll-controlled hero rotation', () => {
  it('turns gently clockwise from the first frame without input', () => {
    const motion = start();
    expect(run(motion, 1)).toBeLessThan(HERO_ANGLE);
    expect(run(motion, 60)).toBeCloseTo(HERO_ANGLE - .066, 2);
    expect(motion.offset).toBe(0);
  });
  it('smoothly retraces the scroll offset without stopping the idle rotation', () => {
    const target = heroScrollAngle(240), motion = start(target);
    run(motion, 1);
    expect(motion.offset).toBeLessThan(0);
    expect(motion.offset).toBeGreaterThan(target);
    run(motion, 60);
    expect(motion.offset).toBe(target);
    motion.target += heroScrollAngle(-240);
    expect(run(motion, 60)).toBeCloseTo(motion.idle, 10);
    expect(motion.offset).toBe(0);
    expect(motion.idle).toBeLessThan(HERO_ANGLE - .1);
  });
  it('normalizes line and page deltas and caps unusually large events', () => {
    expect(heroScrollAngle(3, 1)).toBe(heroScrollAngle(48));
    expect(heroScrollAngle(-1, 2, 300)).toBe(heroScrollAngle(-300));
    expect(heroScrollAngle(20000)).toBe(heroScrollAngle(600));
    expect(heroScrollAngle(NaN)).toBe(0);
  });
  it('uses elapsed time rather than frame count and caps a long resumed frame', () => {
    const target = heroScrollAngle(200);
    expect(run(start(target), 6, 30)).toBeCloseTo(run(start(target), 24, 120), 10);
    expect(advanceHeroMotion(start(target), 10)).toBe(advanceHeroMotion(start(target), .05));
  });
});
