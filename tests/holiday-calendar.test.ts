import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  daysUntilNewYear,
  formatDaysUntilNewYear,
  getDayGreeting,
  getHolidayEvent,
  greetingForName,
} from '../src/lib/holiday/calendar';

describe('daysUntilNewYear', () => {
  it('считает календарные дни независимо от часа', () => {
    assert.equal(daysUntilNewYear(new Date(2026, 11, 26, 23, 59)), 6);
    assert.equal(daysUntilNewYear(new Date(2026, 11, 31, 23, 59)), 1);
    assert.equal(daysUntilNewYear(new Date(2028, 0, 1)), 366);
  });

  it('учитывает високосный год и смену даты', () => {
    assert.equal(daysUntilNewYear(new Date(2028, 1, 29)), 307);
    assert.equal(daysUntilNewYear(new Date(2026, 11, 31, 0, 0)), 1);
    assert.equal(daysUntilNewYear(new Date(2027, 0, 1, 0, 0)), 365);
  });
});

describe('getHolidayEvent', () => {
  it('размечает ключевые даты сезона', () => {
    assert.equal(getHolidayEvent(new Date(2026, 10, 30)), 'off-season');
    assert.equal(getHolidayEvent(new Date(2026, 11, 1)), 'season-open');
    assert.equal(getHolidayEvent(new Date(2026, 11, 24)), 'december');
    assert.equal(getHolidayEvent(new Date(2026, 11, 25)), 'last-week');
    assert.equal(getHolidayEvent(new Date(2026, 11, 26)), 'last-week');
    assert.equal(getHolidayEvent(new Date(2026, 11, 31)), 'new-year-eve');
    assert.equal(getHolidayEvent(new Date(2027, 0, 1)), 'new-year');
    assert.equal(getHolidayEvent(new Date(2027, 0, 7)), 'christmas');
    assert.equal(getHolidayEvent(new Date(2027, 0, 14)), 'old-new-year');
    assert.equal(getHolidayEvent(new Date(2027, 0, 15)), 'off-season');
  });
});

describe('formatDaysUntilNewYear', () => {
  it('склоняет дни по-русски', () => {
    assert.equal(formatDaysUntilNewYear(1), '1 день');
    assert.equal(formatDaysUntilNewYear(2), '2 дня');
    assert.equal(formatDaysUntilNewYear(5), '5 дней');
    assert.equal(formatDaysUntilNewYear(11), '11 дней');
    assert.equal(formatDaysUntilNewYear(21), '21 день');
  });
});

describe('greetings', () => {
  it('подставляет имя или запасное обращение', () => {
    assert.equal(greetingForName('Алексей'), 'Привет, Алексей!');
    assert.equal(greetingForName(''), 'Привет, Тайный Санта!');
    assert.equal(greetingForName(null), 'Привет, Тайный Санта!');
  });

  it('выбирает одну реплику на локальный день', () => {
    const morning = getDayGreeting(new Date(2026, 11, 26, 8, 0));
    const evening = getDayGreeting(new Date(2026, 11, 26, 22, 0));
    const nextDay = getDayGreeting(new Date(2026, 11, 27, 8, 0));

    assert.equal(morning, evening);
    assert.notEqual(morning, nextDay);
  });
});
