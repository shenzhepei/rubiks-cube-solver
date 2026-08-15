import { describe, expect, it } from 'vitest';
import { defaultLanguage, resolveLanguage } from './language';

describe('language preference', () => {
  it('defaults missing and invalid values to English', () => {
    expect(resolveLanguage(null)).toBe(defaultLanguage);
    expect(resolveLanguage('fr')).toBe(defaultLanguage);
  });

  it('restores supported explicit choices', () => {
    expect(resolveLanguage('en')).toBe('en');
    expect(resolveLanguage('zh-CN')).toBe('zh-CN');
  });
});
