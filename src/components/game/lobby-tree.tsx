'use client';

import { useMemo, type CSSProperties } from 'react';
import type { LobbyGame, LobbyParticipant } from '@/lib/game-access';
import {
  TOY_COLORS,
  assignToyColorIndexes,
  getToyPlacement,
  getTreeState,
} from '@/lib/holiday/tree';
import { participantCaption } from '@/lib/participant-display';
import { TreeSecretSlot } from '@/components/holiday/secret-scene';
import { useHolidayTap } from '@/components/holiday/holiday-tap';
import { useHoliday } from '@/components/providers/holiday-provider';
import { TreeDrawing } from '@/components/game/tree-drawing';
import { cn } from '@/lib/utils';
import styles from './lobby-tree.module.css';

type LobbyTreeProps = {
  participants: LobbyParticipant[];
  status: LobbyGame['status'];
  selectedId: string | null;
  newIds: string[];
  onSelect: (participantId: string) => void;
};

function ToyUserIcon() {
  return (
    <svg className={styles.toyIcon} viewBox="0 0 36 36" aria-hidden="true">
      <circle cx="18" cy="12" r="6.2" fill="none" stroke="currentColor" strokeWidth="2.6" />
      <path
        d="M7 28 C7 20.5, 11.8 18.4, 18 18.4 C24.2 18.4, 29 20.5, 29 28 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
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
  const toyColors = useMemo(
    () => assignToyColorIndexes(participants.map((participant) => participant.id)),
    [participants],
  );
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
          const color = toyColors[index] ?? 0;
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
                '--toy': TOY_COLORS[color],
              } as CSSProperties}
              aria-pressed={selectedId === participant.id}
              aria-label={`Игрушка участника ${participantCaption(participant.name, participant.handle)}`}
              onClick={() => onSelect(participant.id)}
            >
              <span className={styles.toyCap} aria-hidden="true" />
              <span className={styles.toyMark}>
                <ToyUserIcon />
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
