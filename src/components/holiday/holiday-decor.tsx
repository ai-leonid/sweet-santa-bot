'use client';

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
];

const LIGHTS = 9;

export function HolidayDecor() {
  return (
    <div className={styles.layer} aria-hidden="true">
      <img className={styles.sprigLeft} src="/holiday/fir-sprig.svg" alt="" width={72} height={48} />
      <img className={styles.sprigRight} src="/holiday/fir-sprig.svg" alt="" width={72} height={48} />
      <div className={styles.garland}>
        {Array.from({ length: LIGHTS }, (_, index) => (
          <span
            key={index}
            className={styles.light}
            style={{ animationDelay: `${index * 0.18}s` }}
          />
        ))}
      </div>
      <div className={styles.snow}>
        {FLAKES.map((flake, index) => (
          <span
            key={index}
            className={`${styles.flake} ${flake.wide ? styles.flakeWide : ''}`}
            style={{
              left: flake.left,
              width: flake.size,
              height: flake.size,
              animationDelay: flake.delay,
              animationDuration: flake.duration,
            }}
          />
        ))}
      </div>
    </div>
  );
}
