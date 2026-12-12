import { describe, expect, it } from 'vitest';
import {
  parseDecimal, formatInt, formatLitres, formatMoney, formatTenths, groupLakh, litresToMl, parseNumber, rupeesToPaisa, toDevanagari,
} from '../src/core/format';

describe('format', () => {
  it('groups in lakh/crore', () => {
    expect(groupLakh('0')).toBe('0');
    expect(groupLakh('999')).toBe('999');
    expect(groupLakh('1000')).toBe('1,000');
    expect(groupLakh('123456')).toBe('1,23,456');
    expect(groupLakh('12345678')).toBe('1,23,45,678');
    expect(groupLakh('-123456')).toBe('-1,23,456');
  });
  it('Devanagari digits', () => {
    expect(toDevanagari('0123456789')).toBe('०१२३४५६७८९');
    expect(formatInt(123456, 'ne')).toBe('१,२३,४५६');
    expect(formatInt(123456, 'en')).toBe('1,23,456');
  });
  it('money from integer paisa', () => {
    expect(formatMoney(1842000, 'ne')).toBe('रु १८,४२०');
    expect(formatMoney(1842050, 'ne')).toBe('रु १८,४२०.५०');
    expect(formatMoney(1842005, 'en')).toBe('Rs 18,420.05');
    expect(formatMoney(-42000, 'ne')).toBe('-रु ४२०');
    expect(formatMoney(12345600, 'ne', false)).toBe('१,२३,४५६');
    expect(formatMoney(0, 'en')).toBe('Rs 0');
  });
  it('litres from millilitres', () => {
    expect(formatLitres(6500, 'ne')).toBe('६.५');
    expect(formatLitres(6000, 'ne')).toBe('६');
    expect(formatLitres(6250, 'en')).toBe('6.25');
    expect(formatLitres(1234500, 'en')).toBe('1,234.5');
    expect(formatTenths(65, 'ne')).toBe('६.५');
    expect(formatTenths(80, 'en')).toBe('8');
  });
  it('a comma in litres is a decimal mark, not thousands (6,5 L is not 65 L)', () => {
    expect(parseDecimal('6,5')).toBe(6.5);
    expect(parseDecimal('६,५')).toBe(6.5);
    expect(parseDecimal('6.5')).toBe(6.5);
    expect(parseDecimal('12')).toBe(12);
    expect(parseDecimal('6,5,1')).toBeNaN();
    expect(parseDecimal('6,5.1')).toBeNaN();
    expect(litresToMl('6,5')).toBe(6500);
  });
  it('parses Latin and Devanagari input', () => {
    expect(parseNumber('६.५')).toBe(6.5);
    expect(parseNumber('18,420')).toBe(18420);
    expect(parseNumber('abc')).toBeNaN();
    expect(parseNumber('')).toBeNaN();
    expect(litresToMl('६.५')).toBe(6500);
    expect(rupeesToPaisa('82.5')).toBe(8250);
    expect(rupeesToPaisa('0.1')).toBe(10);
  });
});
