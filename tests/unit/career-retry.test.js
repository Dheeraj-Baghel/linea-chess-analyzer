import { afterEach, expect, it, vi } from 'vitest';
import { activeArchiveCooldown, createArchiveRetry, readArchiveCooldown, rememberArchiveCooldown } from '../../src/careerRetry.js';

afterEach(() => vi.unstubAllGlobals());

it('retries a transient archive request twice with increasing waits and reports progress', async () => {
  const wait = vi.fn(), notify = vi.fn();
  const retry = createArchiveRetry(notify, { wait, random: () => .5 });
  const load = vi.fn().mockRejectedValueOnce({ status: 503 }).mockRejectedValueOnce({ code: 'timeout' }).mockResolvedValueOnce('ok');
  await expect(retry('2026-09', load)).resolves.toBe('ok');
  expect(load).toHaveBeenCalledTimes(3);
  expect(wait.mock.calls).toEqual([[600], [1500]]);
  expect(notify.mock.calls).toEqual([[{ label: '2026-09', attempt: 1 }], [{ label: '2026-09', attempt: 2 }]]);
});

it.each([{ status: 404 }, { status: 403 }, { status: 429, retryAt: Date.now() + 60000 }, { status: 503, retryAt: Date.now() + 60000 }])(
  'does not automatically retry access errors or explicit cooldowns: %o', async error => {
    const wait = vi.fn(), load = vi.fn().mockRejectedValue(error);
    await expect(createArchiveRetry(undefined, { wait })('2026-09', load)).rejects.toBe(error);
    expect(load).toHaveBeenCalledTimes(1);
    expect(wait).not.toHaveBeenCalled();
  },
);

it('caps retries for the whole import during a long provider outage', async () => {
  const wait = vi.fn(), load = vi.fn().mockRejectedValue({ code: 'network' });
  const retry = createArchiveRetry(undefined, { wait });
  for (let i = 0; i < 12; i++) await expect(retry(i, load)).rejects.toMatchObject({ code: 'network' });
  expect(wait).toHaveBeenCalledTimes(8);
  expect(load).toHaveBeenCalledTimes(20);
});

it('keeps the longest live cooldown across reloads and discards expired or invalid timestamps', () => {
  vi.stubGlobal('localStorage', { value: '', getItem() { return this.value; }, setItem(_key, value) { this.value = value; } });
  const now = Date.now();
  expect(rememberArchiveCooldown(now + 120000)).toBe(now + 120000);
  expect(rememberArchiveCooldown(now + 1000)).toBe(now + 120000);
  expect(readArchiveCooldown()).toBe(now + 120000);
  expect(activeArchiveCooldown(now - 1000)).toBe(0);
  expect(activeArchiveCooldown(Number.MAX_SAFE_INTEGER)).toBe(0);
});