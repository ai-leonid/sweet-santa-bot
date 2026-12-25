'use client';

import { useMemo, useState } from 'react';
import type { LobbyGame, LobbyParticipant } from '@/lib/game-access';
import {
  clampTreePage,
  formatTreePageLabel,
  getTreePageItems,
  getTreeState,
  toyBadgeIndex,
} from '@/lib/holiday/tree';
import { TreeSecretSlot } from '@/components/holiday/secret-scene';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import styles from './lobby-tree.module.css';

const TOY_SLOTS = [
  { left: '32%', top: '42%' },
  { left: '68%', top: '42%' },
  { left: '22%', top: '62%' },
  { left: '78%', top: '62%' },
  { left: '38%', top: '78%' },
  { left: '62%', top: '78%' },
] as const;

const TOY_COLORS = [
  'var(--holiday-cranberry)',
  'var(--holiday-gold)',
  'var(--holiday-pine)',
  'var(--holiday-ribbon)',
] as const;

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
      <ellipse cx="120" cy="136" rx="78" ry="8" fill="color-mix(in srgb, var(--holiday-snow) 70%, var(--muted))" />
      <rect x="110" y="112" width="20" height="22" rx="3" fill="#8a5a32" />
      <path d="M120 18 L168 78 H72 Z" fill="var(--holiday-pine)" />
      <path d="M120 40 L182 104 H58 Z" fill="var(--holiday-pine)" />
      <path d="M120 64 L196 124 H44 Z" fill="var(--holiday-pine)" />
      <path d="M92 50 L120 28 L128 50 Z" fill="color-mix(in srgb, var(--holiday-snow) 85%, transparent)" />
      <path d="M78 86 L108 62 L96 90 Z" fill="color-mix(in srgb, var(--holiday-snow) 80%, transparent)" />
      <path d="M148 96 L176 70 L168 102 Z" fill="color-mix(in srgb, var(--holiday-snow) 80%, transparent)" />
      {hasLights ? (
        <g className={styles.lights}>
          <circle cx="96" cy="70" r="4" fill="var(--holiday-lights)" />
          <circle cx="120" cy="62" r="4" fill="var(--holiday-cranberry)" />
          <circle cx="146" cy="72" r="4" fill="var(--holiday-lights)" />
          <circle cx="84" cy="96" r="4" fill="var(--holiday-cranberry)" />
          <circle cx="120" cy="90" r="4" fill="var(--holiday-lights)" />
          <circle cx="156" cy="98" r="4" fill="var(--holiday-cranberry)" />
        </g>
      ) : null}
      {hasStar ? (
        <path
          className={styles.starGlow}
          d="M120 8 l4.2 8.6 9.5.9-7.2 6.3 2.2 9.3-8.7-4.8-8.7 4.8 2.2-9.3-7.2-6.3 9.5-.9z"
          fill="var(--holiday-gold)"
        />
      ) : (
        <circle cx="120" cy="20" r="4" fill="color-mix(in srgb, var(--holiday-snow) 90%, var(--holiday-pine))" />
      )}
      {hasGifts ? (
        <g>
          <rect x="78" y="118" width="22" height="16" rx="2" fill="var(--holiday-cranberry)" />
          <rect x="87" y="118" width="4" height="16" fill="var(--holiday-gold)" />
          <rect x="108" y="122" width="18" height="12" rx="2" fill="var(--holiday-pine)" />
          <rect x="115" y="122" width="4" height="12" fill="var(--holiday-gold)" />
          <rect x="136" y="118" width="22" height="16" rx="2" fill="var(--holiday-gold)" />
          <rect x="145" y="118" width="4" height="16" fill="var(--holiday-cranberry)" />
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
  const [page, setPage] = useState(0);
  const safePage = clampTreePage(page, treeState.pageCount);
  const pageItems = useMemo(
    () => getTreePageItems(participants, safePage),
    [participants, safePage],
  );
  const selected = participants.find((participant) => participant.id === selectedId) ?? null;
  const newIdSet = useMemo(() => new Set(newIds), [newIds]);

  return (
    <div className={styles.wrap}>
      <div className={styles.scene}>
        <TreeDrawing
          hasLights={treeState.hasLights}
          hasStar={treeState.hasStar}
          hasGifts={treeState.hasGifts}
        />
        {pageItems.map((participant, index) => {
          const slot = TOY_SLOTS[index];
          if (!slot) return null;
          const badge = toyBadgeIndex(participant.id);
          return (
            <button
              key={participant.id}
              type="button"
              className={cn(
                styles.toy,
                selectedId === participant.id && styles.toySelected,
                newIdSet.has(participant.id) && styles.toyNew,
              )}
              style={{ left: slot.left, top: slot.top }}
              aria-pressed={selectedId === participant.id}
              aria-label={`Игрушка участника ${participant.name}`}
              onClick={() => onSelect(participant.id)}
            >
              <span
                className={styles.toyMark}
                style={{ background: TOY_COLORS[badge] }}
              >
                {TOY_MARKS[badge]}
              </span>
            </button>
          );
        })}
      </div>
      <TreeSecretSlot />
      <p className={styles.caption}>
        {selected ? selected.name : 'Нажмите на игрушку, чтобы увидеть имя'}
      </p>
      {treeState.pageCount > 1 ? (
        <div className={styles.pager}>
          <Button
            type="button"
            variant="outline"
            className={styles.pagerBtn}
            onClick={() => setPage(safePage - 1)}
            disabled={safePage === 0}
          >
            Назад
          </Button>
          <span className="text-sm text-muted-foreground">
            {formatTreePageLabel(safePage, participants.length)}
          </span>
          <Button
            type="button"
            variant="outline"
            className={styles.pagerBtn}
            onClick={() => setPage(safePage + 1)}
            disabled={safePage >= treeState.pageCount - 1}
          >
            Дальше
          </Button>
        </div>
      ) : null}
    </div>
  );
}
