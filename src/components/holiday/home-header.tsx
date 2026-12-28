'use client';

import { useEffect, useState } from 'react';
import {
  formatClockToMidnight,
  getDayGreeting,
  getHolidayEvent,
  getSeasonLine,
  greetingForHoliday,
  msUntilNextLocalMidnight,
} from '@/lib/holiday/calendar';
import { HOME_GAMES_TITLE } from '@/lib/holiday/copy';
import { HeaderSecretSlot } from '@/components/holiday/secret-scene';

function NewYearClock() {
  const [label, setLabel] = useState('00:00:00');

  useEffect(() => {
    let timer = 0;
    const tick = () => setLabel(formatClockToMidnight(new Date()));
    const start = () => {
      tick();
      window.clearInterval(timer);
      timer = window.setInterval(tick, 1000);
    };
    const stop = () => {
      window.clearInterval(timer);
      timer = 0;
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') start();
      else stop();
    };
    if (document.visibilityState === 'visible') start();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return (
    <p className="text-sm text-muted-foreground" aria-live="off">
      До полуночи {label}
    </p>
  );
}

export function HomeHeader({ firstName }: { firstName?: string | null }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const refresh = () => setNow(new Date());
    refresh();

    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisible);

    const timeout = window.setTimeout(refresh, msUntilNextLocalMidnight(new Date()) + 50);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.clearTimeout(timeout);
    };
  }, [now ? now.toDateString() : 'pending']);

  const seasonLine = now ? getSeasonLine(now) : null;
  const isEve = now ? getHolidayEvent(now) === 'new-year-eve' : false;

  return (
    <div className="min-w-0 space-y-1">
      <p className="break-words text-lg font-semibold leading-snug">
        {now ? greetingForHoliday(now, firstName) : 'Привет, Тайный Санта!'}
      </p>
      <p className="text-sm text-muted-foreground">{now ? getDayGreeting(now) : 'Пора творить новогодние чудеса!'}</p>
      {isEve ? <NewYearClock /> : null}
      {seasonLine ? <p className="text-sm text-holiday-pine">{seasonLine}</p> : null}
    </div>
  );
}

export function HomeGamesTitle() {
  return (
    <div className="col-span-full flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      <h1 className="text-2xl font-bold">{HOME_GAMES_TITLE}</h1>
      <HeaderSecretSlot />
    </div>
  );
}
