import { describe, expect, it } from 'vitest';
import { shareText } from '../src/core/shareText';
import type { PeriodSummary } from '../src/core/summary';
import { translate } from '../src/i18n/t';

const base: PeriodSummary = {
  ml: 230500, milkings: 30, missed: 0, expected: 1842000, unpriced: 0, rateSpans: [],
  paid: 1800000, diff: -42000, feed: 420000, net: 1380000, netFromPaid: true,
};

describe('share text', () => {
  it('reads as a plain Nepali message', () => {
    const txt = shareText(base, 'मङ्सिर १–१५, २०८२', ['रु ८० प्रति लिटर'], 'ne', (k, v) => translate('ne', k, v));
    expect(txt).toContain('डेरीले दिनुपर्ने: रु १८,४२०');
    expect(txt).toContain('डेरीले दिएको: रु १८,०००');
    expect(txt).toContain('फरक: रु ४२० कम दियो');
    expect(txt).toContain('दूध: २३०.५ लिटर (३० पटक)');
    expect(txt).toContain('खुद आम्दानी: रु १३,८००');
    expect(txt).not.toMatch(/[{}]/);
  });
  it('English, unpaid, no feed', () => {
    const txt = shareText({ ...base, paid: null, diff: null, feed: 0, missed: 2 }, 'Mangsir 1–15, 2082', [], 'en', (k, v) => translate('en', k, v));
    expect(txt).toContain('Dairy owes: Rs 18,420');
    expect(txt).toContain('Missed: 2');
    expect(txt).not.toContain('Dairy paid');
    expect(txt).not.toContain('Net income');
  });
});
