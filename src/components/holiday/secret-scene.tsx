'use client';

import { useHoliday } from '@/components/providers/holiday-provider';
import type { OccupantKind, SecretsOverlay } from '@/lib/holiday/secrets';
import styles from './secret-scene.module.css';

const OCCUPANT_LABEL: Record<OccupantKind, string> = {
  sleigh: 'Сани',
  'golden-flake': 'Снежинка',
  cookie: 'Печенье',
  mandarin: 'Мандарин',
  deer: 'Олень',
};

const OVERLAY_LABEL: Record<string, string> = {
  santa: 'Секрет найден',
  blizzard: 'Секрет найден',
  sleigh: 'Секрет найден',
  mandarin: 'Секрет найден',
  disco: 'Секрет найден',
  cookie: 'Секрет найден',
  title: 'Секрет найден',
  'golden-flake': 'Секрет найден',
  deer: 'Секрет найден',
  postcard: 'Секрет найден',
  calendar: 'Праздничная сцена',
};

function overlayText(overlay: SecretsOverlay): string {
  return OVERLAY_LABEL[overlay.id] ?? 'Секрет найден';
}

function OccupantButton({
  kind,
  appearanceId,
}: {
  kind: OccupantKind;
  appearanceId: string;
}) {
  const { collectSecret } = useHoliday();

  return (
    <button
      type="button"
      className={styles.slotBtn}
      onClick={() => collectSecret(appearanceId)}
    >
      {OCCUPANT_LABEL[kind]}
    </button>
  );
}

export function HeaderSecretSlot() {
  const { secrets } = useHoliday();
  const occupant = secrets.occupant;
  const show = occupant && occupant.kind !== 'cookie';

  return (
    <div className={`${styles.slot} ${styles.headerSlot}`}>
      {show && occupant ? (
        <OccupantButton kind={occupant.kind} appearanceId={occupant.appearanceId} />
      ) : null}
    </div>
  );
}

export function TreeSecretSlot() {
  const { secrets } = useHoliday();
  const occupant = secrets.occupant;
  const show = occupant && (occupant.kind === 'cookie' || occupant.kind === 'mandarin');

  return (
    <div className={`${styles.slot} ${styles.treeSlot}`}>
      {show && occupant ? (
        <OccupantButton kind={occupant.kind} appearanceId={occupant.appearanceId} />
      ) : null}
    </div>
  );
}

export function SecretScene() {
  const { secrets, resolvedMotion, closeSecretOverlay } = useHoliday();
  const overlay = secrets.overlay;
  if (!overlay) return null;

  return (
    <div className={styles.overlay} role="status">
      <p className="text-sm">{overlayText(overlay)}</p>
      {resolvedMotion === 'full' ? null : (
        <p className="mt-1 text-xs text-muted-foreground">Без движения, ответ текстом.</p>
      )}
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
