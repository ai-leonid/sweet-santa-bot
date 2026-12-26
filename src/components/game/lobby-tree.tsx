'use client';

import { useMemo } from 'react';
import type { LobbyGame, LobbyParticipant } from '@/lib/game-access';
import {
  TOY_COLORS,
  getToyPlacement,
  getTreeState,
  toyBadgeIndex,
  toyColorIndex,
} from '@/lib/holiday/tree';
import { participantCaption } from '@/lib/participant-display';
import { TreeSecretSlot } from '@/components/holiday/secret-scene';
import { useHolidayTap } from '@/components/holiday/holiday-tap';
import { useHoliday } from '@/components/providers/holiday-provider';
import { cn } from '@/lib/utils';
import styles from './lobby-tree.module.css';

const TOY_MARKS = ['*', '+', 'o', 'x'] as const;

type LobbyTreeProps = {
  participants: LobbyParticipant[];
  status: LobbyGame['status'];
  selectedId: string | null;
  newIds: string[];
  onSelect: (participantId: string) => void;
};

function TreeDrawing({
  hasLights,
  hasStar,
  hasGifts,
}: {
  hasLights: boolean;
  hasStar: boolean;
  hasGifts: boolean;
}) {
  return (
    <svg className={styles.svg} viewBox="0 0 240 148" aria-hidden="true">
      <ellipse cx="120" cy="138" rx="86" ry="8" fill="color-mix(in srgb, var(--holiday-snow) 78%, var(--muted))" />
      <ellipse cx="120" cy="136" rx="62" ry="5" fill="color-mix(in srgb, var(--holiday-snow) 55%, transparent)" />
      <path d="M112 108 h16 l3 26 h-22 z" fill="#7a4b28" />
      <path d="M116 110 h8 v22 h-8 z" fill="#9a6236" />
      <path
        d="M120 20 C132 34 150 42 168 50 C150 54 140 58 134 66 C152 74 176 86 194 98 C168 100 150 106 140 114 C162 120 186 128 204 136 L36 136 C54 128 78 120 100 114 C90 106 72 100 46 98 C64 86 88 74 106 66 C100 58 90 54 72 50 C90 42 108 34 120 20 Z"
        fill="color-mix(in srgb, var(--holiday-pine) 78%, #0b2a20)"
      />
      <path
        d="M120 26 C130 38 146 46 160 54 C146 57 136 62 130 70 C146 78 168 88 184 100 C162 102 146 108 136 116 C154 121 174 128 190 134 L50 134 C66 128 86 121 104 116 C94 108 78 102 56 100 C72 88 94 78 110 70 C104 62 94 57 80 54 C94 46 110 38 120 26 Z"
        fill="var(--holiday-pine)"
      />
      <path
        d="M120 34 C128 44 140 50 152 56 C140 59 132 64 128 72 C140 78 156 86 168 96 C150 98 138 104 130 110 C144 114 158 120 170 126 L70 126 C82 120 96 114 110 110 C102 104 90 98 72 96 C84 86 100 78 112 72 C108 64 100 59 88 56 C100 50 112 44 120 34 Z"
        fill="color-mix(in srgb, var(--holiday-pine) 82%, #d7f3e4)"
      />
      <path d="M92 52 C104 44 116 40 122 36 C118 46 108 52 96 56 Z" fill="color-mix(in srgb, var(--holiday-snow) 88%, transparent)" />
      <path d="M74 84 C88 74 100 68 108 64 C102 76 90 84 76 90 Z" fill="color-mix(in srgb, var(--holiday-snow) 82%, transparent)" />
      <path d="M150 92 C164 82 176 78 186 76 C178 88 166 96 150 100 Z" fill="color-mix(in srgb, var(--holiday-snow) 82%, transparent)" />
      <path d="M58 118 C78 110 96 108 108 108 C94 116 78 122 60 124 Z" fill="color-mix(in srgb, var(--holiday-snow) 70%, transparent)" />
      {hasLights ? (
        <g className={styles.lights}>
          <path d="M78 78 C96 70 120 68 144 78 C160 84 170 94 176 104" fill="none" stroke="color-mix(in srgb, var(--holiday-gold) 55%, transparent)" strokeWidth="1.4" />
          <path d="M70 104 C92 96 120 94 150 104 C164 110 174 118 180 124" fill="none" stroke="color-mix(in srgb, var(--holiday-gold) 55%, transparent)" strokeWidth="1.4" />
          <circle cx="96" cy="74" r="3.6" fill="var(--holiday-lights)" />
          <circle cx="120" cy="68" r="3.6" fill="var(--holiday-cranberry)" />
          <circle cx="146" cy="76" r="3.6" fill="var(--holiday-lights)" />
          <circle cx="86" cy="100" r="3.6" fill="var(--holiday-cranberry)" />
          <circle cx="120" cy="96" r="3.6" fill="var(--holiday-lights)" />
          <circle cx="156" cy="102" r="3.6" fill="var(--holiday-cranberry)" />
        </g>
      ) : null}
      {hasStar ? (
        <path
          className={styles.starGlow}
          d="M120 6 l4.4 9 10 .9-7.6 6.6 2.3 9.8-9.1-5-9.1 5 2.3-9.8-7.6-6.6 10-.9z"
          fill="var(--holiday-gold)"
        />
      ) : (
        <circle cx="120" cy="20" r="4" fill="color-mix(in srgb, var(--holiday-snow) 90%, var(--holiday-pine))" />
      )}
      {hasGifts ? (
        <g>
          <rect x="74" y="120" width="24" height="16" rx="2" fill="var(--holiday-cranberry)" />
          <rect x="84" y="120" width="4" height="16" fill="var(--holiday-gold)" />
          <rect x="78" y="116" width="16" height="6" rx="2" fill="var(--holiday-gold)" />
          <rect x="106" y="124" width="20" height="12" rx="2" fill="var(--holiday-pine)" />
          <rect x="114" y="124" width="4" height="12" fill="var(--holiday-gold)" />
          <rect x="110" y="120" width="12" height="5" rx="2" fill="var(--holiday-cranberry)" />
          <rect x="138" y="120" width="24" height="16" rx="2" fill="var(--holiday-gold)" />
          <rect x="148" y="120" width="4" height="16" fill="var(--holiday-cranberry)" />
          <rect x="142" y="116" width="16" height="6" rx="2" fill="var(--holiday-cranberry)" />
        </g>
      ) : null}
    </svg>
  );
}

export function LobbyTree({
  participants,
  status,
  selectedId,
  newIds,
  onSelect,
}: LobbyTreeProps) {
  const treeState = getTreeState(participants.length, status);
  const selected = participants.find((participant) => participant.id === selectedId) ?? null;
  const newIdSet = useMemo(() => new Set(newIds), [newIds]);
  const { tapSecret, secrets, resolvedMotion } = useHoliday();
  const treeTap = useHolidayTap();
  const disco = secrets.overlay?.id === 'disco';
  const discoFading = disco && Boolean(secrets.overlay?.fading);
  const discoLive = disco && resolvedMotion === 'full' && !discoFading;

  return (
    <div className={styles.wrap}>
      <div className={`${styles.scene} ${treeTap.pressed ? styles.treeTap : ''} ${disco ? styles.disco : ''} ${disco && resolvedMotion !== 'full' ? styles.discoStill : ''} ${discoFading ? styles.discoFading : ''}`}>
        <TreeDrawing
          hasLights={treeState.hasLights}
          hasStar={treeState.hasStar}
          hasGifts={treeState.hasGifts}
        />
        {disco ? (
          <div className={`${styles.discoShow} ${discoLive ? styles.discoLive : ''}`} aria-hidden="true">
            <i className={styles.discoStage} />
            <i className={styles.discoGlow} />
            <i className={`${styles.discoBeam} ${styles.discoBeamA}`} />
            <i className={`${styles.discoBeam} ${styles.discoBeamB}`} />
            <i className={`${styles.discoBeam} ${styles.discoBeamC}`} />
            <i className={`${styles.discoBeam} ${styles.discoBeamD}`} />
            <i className={styles.discoBall} />
            <i className={`${styles.discoSpark} ${styles.discoSparkA}`} />
            <i className={`${styles.discoSpark} ${styles.discoSparkB}`} />
            <i className={`${styles.discoSpark} ${styles.discoSparkC}`} />
            <i className={`${styles.discoSpark} ${styles.discoSparkD}`} />
            <i className={`${styles.discoSpark} ${styles.discoSparkE}`} />
            <i className={`${styles.discoSpark} ${styles.discoSparkF}`} />
          </div>
        ) : null}
        <button
          type="button"
          className={styles.treeBtn}
          aria-label="Елка"
          onClick={() => tapSecret('disco', participants.length)}
          {...treeTap.tapProps}
        />
        {participants.map((participant, index) => {
          const slot = getToyPlacement(index);
          const badge = toyBadgeIndex(participant.id);
          const color = toyColorIndex(participant.id);
          return (
            <button
              key={participant.id}
              type="button"
              className={cn(
                styles.toy,
                selectedId === participant.id && styles.toySelected,
                newIdSet.has(participant.id) && styles.toyNew,
                discoLive && styles.toyDisco,
              )}
              style={{
                left: slot.left,
                top: slot.top,
                zIndex: selectedId === participant.id ? 40 : 2 + index,
              }}
              aria-pressed={selectedId === participant.id}
              aria-label={`Игрушка участника ${participantCaption(participant.name, participant.handle)}`}
              onClick={() => onSelect(participant.id)}
            >
              <span
                className={styles.toyMark}
                style={{ background: TOY_COLORS[color] }}
              >
                {TOY_MARKS[badge]}
              </span>
            </button>
          );
        })}
      </div>
      <TreeSecretSlot />
      <p className={styles.caption}>
        {selected ? participantCaption(selected.name, selected.handle) : 'Нажмите на игрушку, чтобы увидеть имя'}
      </p>
    </div>
  );
}
