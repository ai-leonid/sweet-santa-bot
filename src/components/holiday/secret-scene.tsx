'use client';

import { secretSceneText } from '@/lib/holiday/copy';
import type { OccupantKind, SecretsOverlay, TitleSecretKey } from '@/lib/holiday/secrets';
import { useHolidayTap } from '@/components/holiday/holiday-tap';
import { useHoliday } from '@/components/providers/holiday-provider';
import { useTelegram } from '@/components/providers/telegram-provider';
import styles from './secret-scene.module.css';

const OCCUPANT_LABEL: Record<OccupantKind, string> = {
  sleigh: 'Сани Санты',
  'golden-flake': 'Золотая снежинка',
  cookie: 'Печенье для Санты',
  mandarin: 'Спрятанный мандарин',
  deer: 'Спящий олень',
};

const OCCUPANT_SRC: Record<OccupantKind, string> = {
  sleigh: '/holiday/sleigh.svg',
  'golden-flake': '/holiday/logo.svg',
  cookie: '/holiday/cookie.svg',
  mandarin: '/holiday/mandarin.svg',
  deer: '/holiday/deer.svg',
};

function overlayArt(overlay: SecretsOverlay): string | null {
  if (overlay.id === 'title' && overlay.titleKey === 'snowman') return '/holiday/snowman.svg';
  if (overlay.id === 'title' && overlay.titleKey === 'ho-ho-ho') return '/holiday/santa.svg';
  if (overlay.id === 'santa') return '/holiday/santa.svg';
  if (overlay.id === 'sleigh') return '/holiday/sleigh.svg';
  if (overlay.id === 'mandarin') return '/holiday/mandarin.svg';
  if (overlay.id === 'cookie') return '/holiday/cookie.svg';
  if (overlay.id === 'deer') return '/holiday/deer.svg';
  return null;
}

function OccupantButton({
  kind,
  appearanceId,
  eating,
}: {
  kind: OccupantKind;
  appearanceId: string;
  eating?: boolean;
}) {
  const { collectSecret, resolvedMotion } = useHoliday();
  const flake = kind === 'golden-flake';
  const tap = useHolidayTap();

  return (
    <button
      type="button"
      className={`holidayTap ${styles.slotBtn} ${kind === 'sleigh' && resolvedMotion === 'full' ? styles.sleighFly : ''} ${flake ? styles.goldFlake : ''}`}
      aria-label={OCCUPANT_LABEL[kind]}
      onClick={() => collectSecret(appearanceId)}
      {...tap.tapProps}
    >
      {flake ? (
        <span className={styles.goldMark}>*</span>
      ) : (
        <img src={OCCUPANT_SRC[kind]} alt="" width={36} height={36} />
      )}
      {kind === 'cookie' && eating ? (
        <span className={styles.bites} aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      ) : null}
    </button>
  );
}

export function HeaderSecretSlot() {
  const { secrets } = useHoliday();
  const occupant = secrets.occupant;
  const show = occupant && occupant.kind !== 'cookie';

  if (!show || !occupant) return null;

  return (
    <div className={`${styles.slot} ${styles.headerSlot}`}>
      <OccupantButton
        kind={occupant.kind}
        appearanceId={occupant.appearanceId}
        eating={occupant.eating}
      />
    </div>
  );
}

export function TreeSecretSlot() {
  const { secrets } = useHoliday();
  const occupant = secrets.occupant;
  const show = occupant && (occupant.kind === 'cookie' || occupant.kind === 'mandarin');

  if (!show || !occupant) return null;

  return (
    <div className={`${styles.slot} ${styles.treeSlot}`}>
      <OccupantButton
        kind={occupant.kind}
        appearanceId={occupant.appearanceId}
        eating={occupant.eating}
      />
    </div>
  );
}

export function SecretScene() {
  const { secrets, resolvedMotion, closeSecretOverlay } = useHoliday();
  const { user } = useTelegram();
  const overlay = secrets.overlay;
  if (!overlay) return null;

  const art = overlayArt(overlay);
  const blizzardStill = overlay.id === 'blizzard' && resolvedMotion !== 'full';
  const titleKey = overlay.titleKey as TitleSecretKey | null | undefined;
  const calendarStill = overlay.id === 'calendar' && resolvedMotion === 'off';
  const salute = overlay.id === 'calendar' && overlay.calendarKind === 'salute' && resolvedMotion === 'full';

  return (
    <div
      className={`${styles.overlay} ${overlay.id === 'santa' ? styles.santaPeek : ''} ${blizzardStill || calendarStill ? styles.snowCard : ''} ${salute ? styles.salute : ''} ${overlay.fading ? styles.overlayEnding : ''}`}
      role="status"
    >
      {salute ? (
        <div className={styles.saluteSparks} aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
      ) : null}
      {overlay.id === 'calendar' && overlay.calendarKind === 'christmas' ? (
        <span className={styles.overlayArt} aria-hidden="true">*</span>
      ) : null}
      {art ? <img src={art} alt="" width={48} height={48} className={styles.overlayArt} /> : null}
      <p className="text-sm">{secretSceneText({
        id: overlay.id,
        titleKey,
        calendarKind: overlay.calendarKind,
        firstName: user?.firstName,
      })}</p>
      <button
        type="button"
        className="mt-2 min-h-11 text-sm underline"
        onClick={closeSecretOverlay}
      >
        Закрыть
      </button>
    </div>
  );
}
