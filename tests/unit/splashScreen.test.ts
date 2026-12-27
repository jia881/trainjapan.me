import { describe, expect, it } from 'vitest';
import { shouldSkipSplash } from '@/lib/splashSkip';

describe('shouldSkipSplash', () => {
  it('plays splash on pure homepage cold start', () => {
    expect(shouldSkipSplash('', '', false)).toBe(false);
    expect(shouldSkipSplash('?season=autumn', '', false)).toBe(false);
    expect(shouldSkipSplash('?lang=en', '', false)).toBe(false);
    expect(shouldSkipSplash('?splash=winter-1', '', false)).toBe(false);
  });

  it('skips splash on repeat visits within the same session', () => {
    expect(shouldSkipSplash('', '', true)).toBe(true);
    expect(shouldSkipSplash('?season=spring', '', true)).toBe(true);
  });

  it('plays splash on pure homepage reloads even when already seen in session', () => {
    expect(shouldSkipSplash('', '', true, true)).toBe(false);
    expect(shouldSkipSplash('?season=autumn', '', true, true)).toBe(false);
    expect(shouldSkipSplash('?lang=en', '', true, true)).toBe(false);
    expect(shouldSkipSplash('?route=tokaido-shinkansen', '', true, true)).toBe(true);
    expect(shouldSkipSplash('', '#trip=eyJkIjozfQ', true, true)).toBe(true);
  });

  it('skips splash for all deep-link query params and trip hashes', () => {
    expect(shouldSkipSplash('?route=tokaido-shinkansen', '', false)).toBe(true);
    expect(shouldSkipSplash('?station=tokyo', '', false)).toBe(true);
    expect(shouldSkipSplash('?poi=mount-fuji', '', false)).toBe(true);
    expect(shouldSkipSplash('?pass=all-japan', '', false)).toBe(true);
    expect(shouldSkipSplash('?from=tokyo', '', false)).toBe(true);
    expect(shouldSkipSplash('?to=kyoto', '', false)).toBe(true);
    expect(shouldSkipSplash('', '#trip=eyJkIjozfQ', false)).toBe(true);
    expect(shouldSkipSplash('', '#tripz=abc123', false)).toBe(true);
  });

  it('allows explicit splash preview when no deep-link is present', () => {
    expect(shouldSkipSplash('?splash=spring-1', '', true)).toBe(false);
    expect(shouldSkipSplash('?splash=spring-1&route=tokaido-shinkansen', '', false)).toBe(true);
  });
});
