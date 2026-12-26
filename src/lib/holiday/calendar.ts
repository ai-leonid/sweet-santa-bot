import { DAY_GREETINGS } from './copy';

export type HolidayEvent =
  | 'off-season'
  | 'season-open'
  | 'december'
  | 'last-week'
  | 'new-year-eve'
  | 'new-year'
  | 'january'
  | 'christmas'
  | 'old-new-year';

export function daysUntilNewYear(now: Date): number {
  const year = now.getFullYear();
  const today = Date.UTC(year, now.getMonth(), now.getDate());
  const nextYear = Date.UTC(year + 1, 0, 1);
  return (nextYear - today) / 86_400_000;
}

export function getHolidayEvent(now: Date): HolidayEvent {
  const month = now.getMonth();
  const day = now.getDate();

  if (month === 11) {
    if (day === 1) return 'season-open';
    if (day === 31) return 'new-year-eve';
    if (day >= 25) return 'last-week';
    return 'december';
  }

  if (month === 0) {
    if (day === 1) return 'new-year';
    if (day === 7) return 'christmas';
    if (day === 14) return 'old-new-year';
    if (day <= 14) return 'january';
  }

  return 'off-season';
}

export function formatPlural(count: number, one: string, few: string, many: string): string {
  const abs = Math.abs(count) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return `${count} ${many}`;
  if (last === 1) return `${count} ${one}`;
  if (last >= 2 && last <= 4) return `${count} ${few}`;
  return `${count} ${many}`;
}

export function formatDaysUntilNewYear(days: number): string {
  return formatPlural(days, 'день', 'дня', 'дней');
}

export function greetingForName(firstName: string | null | undefined): string {
  const name = firstName?.trim();
  return name ? `Привет, ${name}!` : 'Привет, Тайный Санта!';
}

export type CalendarSceneKind = 'salute' | 'christmas' | 'old-new-year';

export type SeasonDecor = {
  autoSnow: boolean;
  goldLights: boolean;
  lightsIgnite: boolean;
  christmasStar: boolean;
};

export function greetingForHoliday(now: Date, firstName: string | null | undefined): string {
  if (getHolidayEvent(now) !== 'new-year') return greetingForName(firstName);
  const name = firstName?.trim();
  return name ? `С Новым годом, ${name}!` : 'С Новым годом!';
}

export function getSeasonDecor(now: Date): SeasonDecor {
  const event = getHolidayEvent(now);
  return {
    autoSnow: event !== 'off-season',
    goldLights: event === 'last-week' || event === 'new-year-eve',
    lightsIgnite: event === 'season-open',
    christmasStar: event === 'christmas',
  };
}

export function getCalendarScene(now: Date): CalendarSceneKind | null {
  const event = getHolidayEvent(now);
  if (event === 'new-year') return 'salute';
  if (event === 'christmas') return 'christmas';
  if (event === 'old-new-year') return 'old-new-year';
  return null;
}

export function shouldLaunchCalendarScene(
  now: Date,
  lastCelebrationDate: string | null,
  isSafe: boolean,
): boolean {
  if (!isSafe) return false;
  const scene = getCalendarScene(now);
  if (!scene) return false;
  return lastCelebrationDate !== getLocalDateKey(now);
}

export function getCalendarSceneText(kind: CalendarSceneKind, firstName: string | null | undefined): string {
  if (kind === 'salute') {
    const name = firstName?.trim();
    return name
      ? `С Новым годом, ${name}! Пусть в этом году чудо найдет и вас.`
      : 'С Новым годом! Пусть в этом году чудо найдет и вас.';
  }
  if (kind === 'christmas') return 'С Рождеством! Рождественская звезда уже горит над мастерской.';
  return 'Еще один шанс загадать желание! Старый Новый год тоже считается.';
}

export function getHolidaySeason(now: Date): string {
  // сезон держим до конца января, потом до декабря живет тот же номер года
  if (now.getMonth() === 11) return String(now.getFullYear() + 1);
  return String(now.getFullYear());
}

export function getDayGreeting(now: Date): string {
  const start = Date.UTC(now.getFullYear(), 0, 1);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const dayIndex = Math.round((today - start) / 86_400_000);
  return DAY_GREETINGS[dayIndex % DAY_GREETINGS.length];
}

export function getLocalDateKey(now: Date): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function msUntilNextLocalMidnight(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return next.getTime() - now.getTime();
}

export function formatClockToMidnight(now: Date): string {
  const ms = Math.max(0, msUntilNextLocalMidnight(now));
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':');
}

export function getSeasonLine(now: Date): string | null {
  const event = getHolidayEvent(now);

  if (event === 'new-year-eve') return null;
  if (event === 'new-year') return null;
  if (event === 'christmas') return 'С Рождеством!';
  if (event === 'old-new-year') return 'Еще один шанс загадать желание!';
  if (event === 'january') return 'Пусть праздник еще немного побудет рядом.';
  if (event === 'off-season') return null;

  return `До Нового года осталось ${formatDaysUntilNewYear(daysUntilNewYear(now))}`;
}
