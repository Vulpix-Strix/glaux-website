import { expect, test } from 'vitest';

import { assetRange } from '@/lib/editorial/asset-range';
import { calendarFile } from '@/lib/editorial/calendar';
import { pauseOnReducedMotion } from '@/lib/editorial/media';

test('calendar handles offsets, injection characters and UTF-8 folding', () => {
  const value = calendarFile({
    title: 'Test, only;\n' + 'á'.repeat(90),
    start: '2000-01-01T12:00:00-03:00',
    end: '2000-01-01T13:00:00-03:00',
    location: 'Local test',
  });
  expect(value).toMatch(/DTSTART:20000101T150000Z/);
  expect(value).toMatch(/Test\\, only\\;\\n/);
  for (const line of value.split('\r\n')) expect(Buffer.byteLength(line) <= 75).toBeTruthy();
  expect(() =>
    calendarFile({ title: 'Test', start: '2000-01-01', end: '2000-01-02', location: 'Test' }),
  ).toThrow(/explicit UTC offset/);
});
test('reduced motion pauses initially and on changes, never resumes and removes listeners', () => {
  class Preference extends EventTarget {
    matches = true;
  }
  const preference = new Preference();
  let pauses = 0;
  const cleanup = pauseOnReducedMotion(preference as unknown as MediaQueryList, () => {
    pauses++;
  });
  expect(pauses).toBe(1);
  preference.matches = false;
  preference.dispatchEvent(new Event('change'));
  expect(pauses).toBe(1);
  preference.matches = true;
  preference.dispatchEvent(new Event('change'));
  expect(pauses).toBe(2);
  cleanup();
  preference.dispatchEvent(new Event('change'));
  expect(pauses).toBe(2);
});
test('development media supports bounded, open and suffix byte ranges for native seeking', () => {
  expect(assetRange('bytes=0-9', 100)).toStrictEqual({ start: 0, end: 9 });
  expect(assetRange('bytes=50-', 100)).toStrictEqual({ start: 50, end: 99 });
  expect(assetRange('bytes=-10', 100)).toStrictEqual({ start: 90, end: 99 });
  expect(assetRange('bytes=0-999', 100)).toStrictEqual({ start: 0, end: 99 });
  expect(assetRange(undefined, 100)).toBe(undefined);
  for (const value of ['bytes=100-', 'bytes=9-1', 'bytes=-0', 'bytes=0-1,5-6', 'bytes=-'])
    expect(() => assetRange(value, 100)).toThrow(/byte range/);
});
