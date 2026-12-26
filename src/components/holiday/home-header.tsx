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
import { useHolidayTap } from '@/components/holiday/holiday-tap';
import { useHoliday } from '@/components/providers/holiday-provider';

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
  const { tapSecret } = useHoliday();
  const flakeTap = useHolidayTap();
  const santaTap = useHolidayTap();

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
    <div className="min-w-0 flex-1 space-y-1">
      <p className="break-words text-lg font-semibold leading-snug">
        {now ? greetingForHoliday(now, firstName) : 'Привет, Тайный Санта!'}
      </p>
      <p className="text-sm text-muted-foreground">{now ? getDayGreeting(now) : 'Пора творить новогодние чудеса!'}</p>
      {isEve ? <NewYearClock /> : null}
      {seasonLine ? <p className="text-sm text-holiday-pine">{seasonLine}</p> : null}
      <div className="flex items-center gap-2 pt-1">
        <h1 className="text-2xl font-bold">{HOME_GAMES_TITLE}</h1>
        <button
          type="button"
          className="holidayTap inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-border bg-card text-lg"
          aria-label="Снежинка у заголовка"
          onClick={() => tapSecret('blizzard')}
          {...flakeTap.tapProps}
        >
          *
        </button>
        <button
          type="button"
          className="holidayTap inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-border bg-card p-1"
          aria-label="Санта в шапке"
          onClick={() => tapSecret('santa')}
          {...santaTap.tapProps}
        >
          <img src="/holiday/santa.svg" alt="" width={36} height={36} />
        </button>
      </div>
      <HeaderSecretSlot />
    </div>
  );
}
