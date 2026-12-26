import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  daysUntilNewYear,
  formatClockToMidnight,
  formatDaysUntilNewYear,
  getCalendarScene,
  getCalendarSceneText,
  getDayGreeting,
  getHolidayEvent,
  getHolidaySeason,
  getSeasonDecor,
  greetingForHoliday,
  greetingForName,
  shouldLaunchCalendarScene,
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

  it('1 января поздравляет по имени', () => {
    assert.equal(greetingForHoliday(new Date(2027, 0, 1, 10, 0), 'Алексей'), 'С Новым годом, Алексей!');
    assert.equal(greetingForHoliday(new Date(2027, 0, 1, 10, 0), ''), 'С Новым годом!');
    assert.equal(greetingForHoliday(new Date(2026, 11, 26, 10, 0), 'Алексей'), 'Привет, Алексей!');
  });
});

describe('seasonal decor and calendar scenes', () => {
  it('на последней неделе добавляет золотые огни, вне сезона убирает автоснег', () => {
    assert.equal(getSeasonDecor(new Date(2026, 11, 1)).lightsIgnite, true);
    assert.equal(getSeasonDecor(new Date(2026, 11, 10)).autoSnow, true);
    assert.equal(getSeasonDecor(new Date(2026, 11, 10)).goldLights, false);
    assert.equal(getSeasonDecor(new Date(2026, 11, 26)).goldLights, true);
    assert.equal(getSeasonDecor(new Date(2026, 11, 31)).goldLights, true);
    assert.equal(getSeasonDecor(new Date(2027, 0, 7)).christmasStar, true);
    assert.equal(getSeasonDecor(new Date(2027, 6, 1)).autoSnow, false);
    assert.equal(getSeasonDecor(new Date(2027, 6, 1)).goldLights, false);
  });

  it('назначает сцены только на 1, 7 и 14 января', () => {
    assert.equal(getCalendarScene(new Date(2027, 0, 1)), 'salute');
    assert.equal(getCalendarScene(new Date(2027, 0, 7)), 'christmas');
    assert.equal(getCalendarScene(new Date(2027, 0, 14)), 'old-new-year');
    assert.equal(getCalendarScene(new Date(2027, 0, 2)), null);
    assert.equal(getCalendarScene(new Date(2026, 11, 31)), null);
  });

  it('не запускает пропущенный праздник задним числом и не повторяет сцену в тот же день', () => {
    const newYear = new Date(2027, 0, 1, 0, 0, 1);
    assert.equal(shouldLaunchCalendarScene(newYear, null, true), true);
    assert.equal(shouldLaunchCalendarScene(newYear, '2027-01-01', true), false);
    assert.equal(shouldLaunchCalendarScene(newYear, null, false), false);
    assert.equal(shouldLaunchCalendarScene(new Date(2027, 0, 2), null, true), false);
    assert.equal(shouldLaunchCalendarScene(new Date(2027, 0, 1), '2026-01-01', true), true);
  });

  it('дает тексты календарных сцен без чужих персональных данных', () => {
    assert.match(getCalendarSceneText('salute', 'Алексей'), /С Новым годом, Алексей/);
    assert.match(getCalendarSceneText('christmas', null), /Рождеств/);
    assert.match(getCalendarSceneText('old-new-year', null), /загадать желание/);
  });

  it('считает часы до полуночи по текущему времени, а не уменьшает сохраненный счетчик', () => {
    assert.equal(formatClockToMidnight(new Date(2026, 11, 31, 23, 59, 59)), '00:00:01');
    assert.equal(formatClockToMidnight(new Date(2026, 11, 31, 0, 0, 0)), '24:00:00');
    assert.equal(formatClockToMidnight(new Date(2027, 0, 1, 0, 0, 0)), '24:00:00');
  });

  it('держит сезон нового года через январь до середины месяца', () => {
    assert.equal(getHolidaySeason(new Date(2026, 11, 26)), '2027');
    assert.equal(getHolidaySeason(new Date(2027, 0, 14)), '2027');
    assert.equal(getHolidaySeason(new Date(2027, 0, 15)), '2027');
    assert.equal(getHolidaySeason(new Date(2027, 11, 1)), '2028');
  });
});
