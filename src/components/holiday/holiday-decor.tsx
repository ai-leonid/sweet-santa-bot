'use client';

import type { CSSProperties } from 'react';
import { useHoliday } from '@/components/providers/holiday-provider';
import styles from './holiday-decor.module.css';

const FLAKES = [
  { left: '6%', size: 4, delay: '0s', duration: '12s' },
  { left: '14%', size: 6, delay: '1.4s', duration: '15s' },
  { left: '22%', size: 3, delay: '0.6s', duration: '11s' },
  { left: '31%', size: 5, delay: '2.2s', duration: '16s' },
  { left: '39%', size: 4, delay: '0.9s', duration: '13s' },
  { left: '47%', size: 7, delay: '1.8s', duration: '18s' },
  { left: '55%', size: 3, delay: '0.3s', duration: '10s' },
  { left: '63%', size: 5, delay: '2.6s', duration: '14s' },
  { left: '71%', size: 4, delay: '1.1s', duration: '12s' },
  { left: '79%', size: 6, delay: '0.4s', duration: '17s' },
  { left: '87%', size: 3, delay: '2s', duration: '11s' },
  { left: '94%', size: 5, delay: '1.6s', duration: '15s' },
  { left: '10%', size: 4, delay: '3s', duration: '13s', wide: true },
  { left: '27%', size: 3, delay: '3.4s', duration: '16s', wide: true },
  { left: '43%', size: 5, delay: '2.8s', duration: '12s', wide: true },
  { left: '58%', size: 4, delay: '3.8s', duration: '14s', wide: true },
  { left: '74%', size: 6, delay: '3.1s', duration: '18s', wide: true },
  { left: '83%', size: 3, delay: '4.2s', duration: '11s', wide: true },
  { left: '91%', size: 5, delay: '2.4s', duration: '15s', wide: true },
  { left: '3%', size: 4, delay: '4s', duration: '13s', wide: true },
  { left: '4%', size: 5, delay: '0s', duration: '1.4s', storm: true },
  { left: '11%', size: 4, delay: '0.12s', duration: '1.7s', storm: true },
  { left: '18%', size: 6, delay: '0.24s', duration: '1.5s', storm: true },
  { left: '25%', size: 3, delay: '0.08s', duration: '1.8s', storm: true },
  { left: '32%', size: 5, delay: '0.3s', duration: '1.3s', storm: true },
  { left: '38%', size: 4, delay: '0.16s', duration: '1.6s', storm: true },
  { left: '45%', size: 7, delay: '0.04s', duration: '1.5s', storm: true },
  { left: '52%', size: 3, delay: '0.28s', duration: '1.9s', storm: true },
  { left: '59%', size: 5, delay: '0.1s', duration: '1.4s', storm: true },
  { left: '66%', size: 4, delay: '0.22s', duration: '1.7s', storm: true },
  { left: '73%', size: 6, delay: '0.06s', duration: '1.3s', storm: true },
  { left: '80%', size: 3, delay: '0.18s', duration: '1.8s', storm: true },
  { left: '86%', size: 5, delay: '0.26s', duration: '1.5s', storm: true },
  { left: '93%', size: 4, delay: '0.14s', duration: '1.6s', storm: true },
  { left: '8%', size: 6, delay: '0.32s', duration: '1.4s', storm: true },
  { left: '21%', size: 4, delay: '0.36s', duration: '1.7s', storm: true },
  { left: '34%', size: 5, delay: '0.02s', duration: '1.5s', storm: true },
  { left: '48%', size: 3, delay: '0.2s', duration: '1.9s', storm: true },
  { left: '61%', size: 6, delay: '0.34s', duration: '1.3s', storm: true },
  { left: '75%', size: 4, delay: '0.09s', duration: '1.6s', storm: true },
  { left: '88%', size: 5, delay: '0.21s', duration: '1.4s', storm: true },
  { left: '97%', size: 3, delay: '0.27s', duration: '1.8s', storm: true },
  { left: '2%', size: 7, delay: '0.4s', duration: '1.2s', storm: true },
  { left: '15%', size: 6, delay: '0.44s', duration: '1.5s', storm: true },
  { left: '28%', size: 8, delay: '0.38s', duration: '1.3s', storm: true },
  { left: '41%', size: 5, delay: '0.48s', duration: '1.6s', storm: true },
  { left: '54%', size: 7, delay: '0.42s', duration: '1.4s', storm: true },
  { left: '69%', size: 6, delay: '0.46s', duration: '1.2s', storm: true },
  { left: '82%', size: 8, delay: '0.5s', duration: '1.5s', storm: true },
  { left: '90%', size: 5, delay: '0.39s', duration: '1.7s', storm: true },
  { left: '12%', size: 7, delay: '0.52s', duration: '1.3s', storm: true },
  { left: '36%', size: 6, delay: '0.55s', duration: '1.6s', storm: true },
  { left: '63%', size: 8, delay: '0.58s', duration: '1.4s', storm: true },
  { left: '84%', size: 7, delay: '0.61s', duration: '1.2s', storm: true },
];

const LIGHTS = 9;

export function HolidayDecor() {
  const { secrets, seasonDecor, resolvedMotion } = useHoliday();
  const blizzard = secrets.overlay?.id === 'blizzard';
  const blizzardFading = blizzard && Boolean(secrets.overlay?.fading);
  const aurora = secrets.overlay?.id === 'title' && secrets.overlay.titleKey === 'north-pole';
  const mandarinRain = secrets.overlay?.id === 'title' && secrets.overlay.titleKey === 'mandarin';
  const showSnow = seasonDecor.autoSnow || blizzard;

  return (
    <div className={styles.layer} aria-hidden="true">
      <img className={styles.sprigLeft} src="/holiday/fir-sprig.svg" alt="" width={72} height={48} />
      <img className={styles.sprigRight} src="/holiday/fir-sprig.svg" alt="" width={72} height={48} />
      <div className={`${styles.garland} ${seasonDecor.goldLights ? styles.garlandGold : ''} ${seasonDecor.lightsIgnite && resolvedMotion === 'full' ? styles.garlandIgnite : ''}`}>
        {Array.from({ length: LIGHTS }, (_, index) => (
          <span
            key={index}
            className={`${styles.light} ${seasonDecor.goldLights ? styles.lightGold : ''}`}
            style={{ animationDelay: `${index * 0.18}s` }}
          />
        ))}
      </div>
      {seasonDecor.christmasStar ? <div className={styles.christmasStar}>*</div> : null}
      {aurora ? <div className={styles.aurora} /> : null}
      {showSnow ? (
      <div className={`${styles.snow} ${blizzard ? styles.snowStorm : ''} ${blizzardFading ? styles.snowStormEnding : ''}`}>
        {blizzard ? <div className={`${styles.blizzardVeil} ${blizzardFading ? styles.blizzardVeilEnding : ''}`} /> : null}
        {FLAKES.map((flake, index) => (
          <span
            key={index}
            className={`${styles.flake} ${flake.wide ? styles.flakeWide : ''} ${flake.storm ? styles.flakeStorm : ''}`}
            style={{
              left: flake.left,
              width: flake.size,
              height: flake.size,
              ['--flake-delay' as '--flake-delay']: flake.delay,
              ['--flake-duration' as '--flake-duration']: flake.duration,
            } as CSSProperties}
          />
        ))}
      </div>
      ) : null}
      {mandarinRain ? (
        <div className={styles.mandarinRain}>
          {Array.from({ length: 8 }, (_, index) => (
            <img
              key={index}
              src="/holiday/mandarin.svg"
              alt=""
              width={28}
              height={28}
              style={{ left: `${8 + index * 11}%`, animationDelay: `${index * 0.12}s` }}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
