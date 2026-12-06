import { describe, expect, it } from 'vitest';
import {
  ENABLED_LOCALES, LOCALE_TARGETS, localeDirection, matchPreferredLocale,
  matchTargetLocale, resolveLocale,
} from './localeConfig';

describe('locale negotiation', () => {
  const targets = LOCALE_TARGETS.map((item) => item.id);
  it('enables every primary target exactly once', () => {
    expect([...ENABLED_LOCALES].sort()).toEqual([...targets].sort());
    expect(new Set(ENABLED_LOCALES).size).toBe(15);
  });
  it.each([
    ['en-GB', 'en'], ['ja-JP', 'ja'], ['es-MX', 'es'], ['pt-BR', 'pt-BR'],
    ['zh-CN', 'zh-Hans'], ['zh-TW', 'zh-Hant'], ['zh-HK', 'zh-Hant'],
    ['zh-Hans-TW', 'zh-Hans'], ['zh-Hant-CN', 'zh-Hant'], ['ko-KR', 'ko'],
    ['de-DE', 'de'], ['fr-CA', 'fr'], ['ru-RU', 'ru'], ['id-ID', 'id'],
    ['in-ID', 'id'], ['hi-IN', 'hi'], ['ar-SA', 'ar'], ['tr-TR', 'tr'], ['vi-VN', 'vi'],
  ])('maps %s to %s', (tag, expected) => {
    expect(matchTargetLocale(tag)).toBe(expected);
    expect(matchPreferredLocale([tag], targets)).toBe(expected);
  });
  it('respects preference order and skips unavailable languages', () => {
    expect(matchPreferredLocale(['fr-CA', 'ja-JP', 'en-US'], targets)).toBe('fr');
    expect(matchPreferredLocale(['fr-CA', 'ja-JP', 'en-US'], ENABLED_LOCALES)).toBe('fr');
    expect(matchPreferredLocale(['xx-ZZ', 'ja-JP', 'en-US'], ENABLED_LOCALES)).toBe('ja');
    expect(matchPreferredLocale(['xx-ZZ'], ENABLED_LOCALES)).toBe('en');
    expect(matchPreferredLocale([], ENABLED_LOCALES)).toBe('en');
  });
  it('prioritizes an enabled manual preference, and never enables an incomplete locale', () => {
    expect(resolveLocale('ja', 'en')).toBe('ja');
    expect(resolveLocale('es', 'ja')).toBe('es');
    expect(resolveLocale('pt-BR', 'ja')).toBe('pt-BR');
    expect(resolveLocale('zh-Hant', 'zh-Hans')).toBe('zh-Hant');
    expect(resolveLocale('ko', 'ja')).toBe('ko');
    expect(resolveLocale('de', 'fr')).toBe('de');
    expect(resolveLocale('fr', 'de')).toBe('fr');
    expect(resolveLocale('ru', 'ja')).toBe('ru');
    expect(resolveLocale('id', 'ja')).toBe('id');
    expect(matchPreferredLocale(['ru-RU', 'en-US'], ENABLED_LOCALES)).toBe('ru');
    expect(matchPreferredLocale(['id-ID', 'en-US'], ENABLED_LOCALES)).toBe('id');
    expect(matchPreferredLocale(['in-ID', 'en-US'], ENABLED_LOCALES)).toBe('id');
    expect(matchPreferredLocale(['de-AT', 'en-US'], ENABLED_LOCALES)).toBe('de');
    expect(matchPreferredLocale(['ko-KR', 'en-US'], ENABLED_LOCALES)).toBe('ko');
    expect(matchPreferredLocale(['zh-CN', 'en-US'], ENABLED_LOCALES)).toBe('zh-Hans');
    expect(matchPreferredLocale(['zh-TW', 'en-US'], ENABLED_LOCALES)).toBe('zh-Hant');
    expect(matchPreferredLocale(['zh-HK', 'en-US'], ENABLED_LOCALES)).toBe('zh-Hant');
    expect(matchPreferredLocale(['pt-BR', 'en-US'], ENABLED_LOCALES)).toBe('pt-BR');
    expect(matchPreferredLocale(['es-MX', 'en-US'], ENABLED_LOCALES)).toBe('es');
    expect(resolveLocale('system', 'ja')).toBe('ja');
    expect(resolveLocale('ar', 'ja')).toBe('ar');
    expect(resolveLocale('hi', 'ar')).toBe('hi');
    expect(resolveLocale('xx-ZZ', 'ja')).toBe('ja');
    expect(matchPreferredLocale(['hi-IN', 'en-US'], ENABLED_LOCALES)).toBe('hi');
    expect(matchPreferredLocale(['ar-SA', 'en-US'], ENABLED_LOCALES)).toBe('ar');
    expect(matchPreferredLocale(['ar-EG', 'en-US'], ENABLED_LOCALES)).toBe('ar');
    expect(localeDirection('hi')).toBe('ltr');
    expect(resolveLocale('tr', 'ja')).toBe('tr');
    expect(resolveLocale('vi', 'ja')).toBe('vi');
    expect(matchPreferredLocale(['tr-TR', 'en-US'], ENABLED_LOCALES)).toBe('tr');
    expect(matchPreferredLocale(['vi-VN', 'en-US'], ENABLED_LOCALES)).toBe('vi');
    expect(localeDirection('ar')).toBe('rtl');
    expect(localeDirection('ja')).toBe('ltr');
  });
});
