'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useTelegram } from '@/components/providers/telegram-provider';
import { getGameDetails, removeOfflineParticipant, setGameArchived } from '@/app/actions/game';
import { runDraw } from '@/app/actions/draw';
import { canArchiveGame, canManageOfflineParticipant, canRenameGame, canRenameParticipant, type LobbyGame } from '@/lib/game-access';
import { formatJoinedAt, parseJoinedAt } from '@/lib/participant-display';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Loader2, Share2, Shuffle, Users, ShieldAlert, Mail, Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AddOfflineParticipantDialog } from '@/components/game/add-offline-participant-dialog';
import { EditOfflineParticipantDialog } from '@/components/game/edit-offline-participant-dialog';
import { GamesBackButton } from '@/components/game/games-back-button';
import { RenameGameDialog } from '@/components/game/rename-game-dialog';
import { ExclusionModal } from '@/components/game/exclusion-modal';
import { ResultsView } from '@/components/game/results-view';
import { ResultGift } from '@/components/game/result-gift';
import { LobbyTree } from '@/components/game/lobby-tree';
import { DrawScene } from '@/components/game/draw-scene';
import { AppSettings } from '@/components/holiday/app-settings';
import { HolidayDecor } from '@/components/holiday/holiday-decor';
import { gameStatusLabel } from '@/lib/holiday/game-style';
import { inviteShareText } from '@/lib/holiday/copy';
import { useHoliday, useSecretsPage } from '@/components/providers/holiday-provider';
import { TOY_COLORS, assignToyColorIndexes, findNewParticipantIds } from '@/lib/holiday/tree';
import {
  DRAW_CONFIRM_TEXT,
  createDrawSceneState,
  isAssignmentDrawError,
  reduceDrawScene,
  type DrawSceneEvent,
  type DrawSceneState,
} from '@/lib/holiday/draw-scene';
import { cn } from '@/lib/utils';

type LoadGameResult = {
  ok: boolean;
  status?: LobbyGame['status'];
};

export default function GameLobbyPage() {
  const params = useParams();
  const router = useRouter();
  const { webApp, user: telegramUser } = useTelegram();
  const { patchSecretsBlockers } = useHoliday();
  useSecretsPage('lobby');

  const [game, setGame] = useState<LobbyGame | null>(null);
  const [isCreator, setIsCreator] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedParticipantId, setSelectedParticipantId] = useState<string | null>(null);
  const [newParticipantIds, setNewParticipantIds] = useState<string[]>([]);
  const [drawState, setDrawState] = useState<DrawSceneState>(createDrawSceneState);
  const [skipDrawVisual, setSkipDrawVisual] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const knownGameIdRef = useRef<string | null>(null);
  const knownParticipantIdsRef = useRef<string[] | null>(null);
  const drawStateRef = useRef(drawState);
  const loadSeqRef = useRef(0);
  const gameIdRef = useRef('');
  drawStateRef.current = drawState;

  const gameId = params.id as string;
  gameIdRef.current = gameId;

  useEffect(() => {
    knownGameIdRef.current = null;
    knownParticipantIdsRef.current = null;
    setNewParticipantIds([]);
    setSelectedParticipantId(null);
    const reset = createDrawSceneState();
    drawStateRef.current = reset;
    setDrawState(reset);
    setSkipDrawVisual(false);
    loadSeqRef.current += 1;
  }, [gameId]);

  const applyDrawEvent = useCallback((event: DrawSceneEvent) => {
    const reduced = reduceDrawScene(drawStateRef.current, event);
    drawStateRef.current = reduced.state;
    setDrawState(reduced.state);
    return reduced;
  }, []);

  const loadGame = useCallback(async (): Promise<LoadGameResult> => {
    if (!gameId) {
      setIsLoading(false);
      return { ok: false };
    }
    if (!webApp) return { ok: false };
    if (!webApp.initData) {
      setIsLoading(false);
      return { ok: false };
    }

    const seq = loadSeqRef.current + 1;
    loadSeqRef.current = seq;
    const requestedGameId = gameId;

    try {
      const result = await getGameDetails(webApp.initData, requestedGameId);
      if (seq !== loadSeqRef.current || gameIdRef.current !== requestedGameId) {
        return { ok: false };
      }
      if (result.success && result.game) {
        const nextIds = result.game.participants.map((participant) => participant.id);
        if (knownGameIdRef.current !== result.game.id) {
          knownGameIdRef.current = result.game.id;
          knownParticipantIdsRef.current = nextIds;
          setNewParticipantIds([]);
          setSelectedParticipantId(null);
        } else {
          setNewParticipantIds(findNewParticipantIds(knownParticipantIdsRef.current, nextIds));
          knownParticipantIdsRef.current = nextIds;
          setSelectedParticipantId((current) => (
            current && nextIds.includes(current) ? current : null
          ));
        }
        setGame(result.game);
        setIsCreator(!!result.isCreator);
        return { ok: true, status: result.game.status };
      }
      toast.error(result.error || 'Не удалось загрузить игру');
      return { ok: false };
    } catch {
      if (seq !== loadSeqRef.current || gameIdRef.current !== requestedGameId) {
        return { ok: false };
      }
      toast.error('Что-то пошло не так');
      return { ok: false };
    } finally {
      if (seq === loadSeqRef.current) setIsLoading(false);
    }
  }, [webApp, gameId]);

  const reconcileLobby = useCallback(async () => {
    const loaded = await loadGame();
    if (!loaded.ok || !loaded.status) {
      applyDrawEvent({ type: 'reload-error' });
      return;
    }
    applyDrawEvent({ type: 'reload-ok', status: loaded.status });
  }, [applyDrawEvent, loadGame]);

  const handleRefreshRoster = async () => {
    setIsRefreshing(true);
    const loaded = await loadGame();
    if (drawStateRef.current.phase === 'refresh-only') {
      if (!loaded.ok || !loaded.status) applyDrawEvent({ type: 'reload-error' });
      else applyDrawEvent({ type: 'reload-ok', status: loaded.status });
    }
    setIsRefreshing(false);
  };

  useEffect(() => {
    patchSecretsBlockers({
      isLoading,
      isDrawOrResult: drawState.phase !== 'idle',
    });
  }, [drawState.phase, isLoading, patchSecretsBlockers]);

  useEffect(() => {
    if (!webApp) return;

    const onBack = () => router.push('/');
    webApp.BackButton.show();
    webApp.BackButton.onClick(onBack);
    loadGame();

    return () => {
      loadSeqRef.current += 1;
      webApp.BackButton.hide();
      webApp.BackButton.offClick(onBack);
    };
  }, [webApp, loadGame, router]);

  const handleShare = () => {
    if (!game?.inviteCode) return;
    const botNameRaw = process.env.NEXT_PUBLIC_TELEGRAM_BOT_NAME?.trim();
    // если в Docker ARG осталось имя переменной, не кладем его в ссылку
    const botName = !botNameRaw || botNameRaw === 'NEXT_PUBLIC_TELEGRAM_BOT_NAME'
      ? 'sweet_santa_bot'
      : botNameRaw;
    const appShortNameRaw = process.env.NEXT_PUBLIC_TELEGRAM_MINI_APP_SHORT_NAME?.trim();
    const appShortName = !appShortNameRaw || appShortNameRaw === 'NEXT_PUBLIC_TELEGRAM_MINI_APP_SHORT_NAME'
      ? ''
      : appShortNameRaw;
    const path = appShortName ? `${botName}/${appShortName}` : botName;
    const link = `https://t.me/${path}?startapp=${game.inviteCode}`;

    if (webApp) {
      webApp.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(inviteShareText(game.title))}`);
    } else {
      navigator.clipboard.writeText(link);
      toast.success('Ссылка скопирована в буфер обмена');
    }
  };

  const handleRemoveOffline = async (participantId: string, participantName: string) => {
    if (!webApp?.initData || !game) return;
    if (!confirm(`Удалить оффлайн-участника ${participantName}?`)) return;
    try {
      const result = await removeOfflineParticipant(webApp.initData, game.id, participantId);
      if (!result.success) {
        toast.error(result.error || 'Не удалось удалить участника');
        return;
      }
      toast.success('Участник удален');
      await loadGame();
    } catch {
      toast.error('Не удалось удалить участника');
    }
  };

  const handleArchive = async (archived: boolean) => {
    if (!webApp?.initData || !game) return;
    if (archived && !confirm('Игра уйдет в архив у всех участников. Продолжить?')) return;
    setIsArchiving(true);
    try {
      const result = await setGameArchived(webApp.initData, game.id, archived);
      if (!result.success) {
        toast.error(result.error || 'Не удалось обновить архив');
        return;
      }
      toast.success(archived ? 'Игра в архиве' : 'Игра снова в списке');
      await loadGame();
    } catch {
      toast.error('Не удалось обновить архив');
    } finally {
      setIsArchiving(false);
    }
  };

  const handleDraw = async () => {
    if (!webApp?.initData || !game) return;
    if (drawStateRef.current.lockActions || drawStateRef.current.phase !== 'idle') return;

    if (!confirm(DRAW_CONFIRM_TEXT)) {
      applyDrawEvent({ type: 'cancel' });
      return;
    }

    const started = applyDrawEvent({ type: 'confirm' });
    if (started.effect !== 'run-draw') return;

    const requestedGameId = game.id;
    setSkipDrawVisual(false);

    try {
      const result = await runDraw(webApp.initData, requestedGameId);
      if (gameIdRef.current !== requestedGameId) return;

      if (result.success) {
        applyDrawEvent({ type: 'success' });
      } else {
        applyDrawEvent({
          type: 'failure',
          assignmentImpossible: isAssignmentDrawError(result.error),
        });
      }
      await reconcileLobby();
    } catch {
      if (gameIdRef.current !== requestedGameId) return;
      applyDrawEvent({ type: 'transport-error' });
      await reconcileLobby();
    }
  };

  if (isLoading) {
    return (
      <div className="relative flex items-center justify-center min-h-screen">
        <div className="absolute left-4 top-4">
          <GamesBackButton />
        </div>
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!game) {
    return (
      <div className="relative flex flex-col items-center justify-center min-h-screen p-4 text-center">
        <div className="absolute left-4 top-4">
          <GamesBackButton />
        </div>
        <ShieldAlert className="h-12 w-12 text-destructive mb-4" />
        <h2 className="text-xl font-bold">Игра не найдена</h2>
        <p className="text-muted-foreground mt-2">Не удалось загрузить данные игры.</p>
        <Button onClick={() => router.push('/')} className="mt-4">На главную</Button>
      </div>
    );
  }

  const isDraft = game.status === 'DRAFT';
  const isCompleted = game.status === 'COMPLETED';
  const rosterLocked = drawState.lockActions;
  const showRefreshOnly = drawState.phase === 'refresh-only';
  const myParticipant = game.participants.find((participant) => participant.userId === telegramUser?.id);
  const toyColorIndexes = assignToyColorIndexes(game.participants.map((participant) => participant.id));

  return (
    <div className="relative z-10 container max-w-md mx-auto px-4 pb-20 pt-10 space-y-4">
      <HolidayDecor />
      <div className="grid grid-cols-[92px_minmax(0,1fr)_92px] items-start gap-2">
        <GamesBackButton />
        <div className="flex min-w-0 flex-col items-center space-y-2">
          <h1 className="text-2xl font-bold text-center break-words">{game.title}</h1>
          <Badge variant={isDraft ? 'secondary' : 'default'}>
            {game.archivedAt ? 'В архиве' : gameStatusLabel(game.status)}
          </Badge>
        </div>
        <div className="flex justify-end gap-1">
          {canRenameGame(isCreator) && !rosterLocked ? (
            <RenameGameDialog gameId={game.id} title={game.title} onSuccess={loadGame} />
          ) : null}
          <AppSettings
            archiveAction={canArchiveGame({ isCreator, status: game.status }) ? {
              archived: Boolean(game.archivedAt),
              busy: isArchiving,
              onToggle: () => {
                void handleArchive(!game.archivedAt);
              },
            } : undefined}
          />
        </div>
      </div>

      <LobbyTree
        participants={game.participants}
        status={game.status}
        selectedId={selectedParticipantId}
        newIds={newParticipantIds}
        onSelect={setSelectedParticipantId}
      />

      <DrawScene
        state={drawState}
        skipVisual={skipDrawVisual}
        onSkip={() => setSkipDrawVisual(true)}
      />

      {showRefreshOnly ? (
        <Card>
          <CardContent className="pt-6 space-y-3">
            {drawState.message ? (
              <p className="text-sm text-center">{drawState.message}</p>
            ) : null}
            <Button
              type="button"
              className="min-h-11 w-full"
              onClick={handleRefreshRoster}
              disabled={isRefreshing}
            >
              {isRefreshing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Обновить игру
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {isDraft && isCreator && !showRefreshOnly && (
        <Card>
          <CardContent className="pt-6 space-y-4">
            <Button
              className="min-h-11 w-full"
              onClick={handleShare}
              variant="outline"
              disabled={rosterLocked}
            >
              <Share2 className="mr-2 h-4 w-4" />
              Пригласить участников
            </Button>

            {rosterLocked ? null : (
              <AddOfflineParticipantDialog gameId={game.id} onSuccess={loadGame} />
            )}

            <Button
              className="min-h-11 w-full"
              onClick={handleDraw}
              disabled={game.participants.length < 3 || rosterLocked}
              variant="default"
            >
              {drawState.phase === 'pending' || drawState.phase === 'checking' ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Shuffle className="mr-2 h-4 w-4" />
              )}
              Начать жеребьевку
            </Button>
            {game.participants.length < 3 && (
              <p className="text-xs text-center text-muted-foreground">
                Чтобы начать, нужно минимум 3 участника.
              </p>
            )}
            {drawState.message && game.status === 'DRAFT' ? (
              <p className="text-sm text-center text-destructive">{drawState.message}</p>
            ) : null}
          </CardContent>
        </Card>
      )}

      {isCompleted && myParticipant && (
        <ResultGift gameId={game.id} participant={myParticipant} />
      )}

      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold flex items-center">
            <Users className="mr-2 h-5 w-5" />
            Участники ({game.participants.length})
          </h2>
          {isDraft ? (
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={handleRefreshRoster}
              disabled={isRefreshing || rosterLocked}
            >
              {isRefreshing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Обновить состав
            </Button>
          ) : null}
        </div>

        <div className="space-y-2">
          {game.participants.map((participant, index) => {
            const isOrganizer = participant.userId === game.creatorId;
            const isSelected = selectedParticipantId === participant.id;
            const isNew = newParticipantIds.includes(participant.id);
            const toyColor = toyColorIndexes[index] ?? 0;
            const showCreatorActions = isDraft && isCreator && !rosterLocked;
            const hasMeta = Boolean(participant.handle) || isOrganizer || participant.isOffline;
            return (
              <Card
                key={participant.id}
                className={cn(
                  'gap-0 overflow-hidden py-0',
                  isSelected && 'ring-2 ring-holiday-gold',
                  isNew && 'bg-holiday-gold/10',
                )}
              >
                <div className="flex flex-col gap-3 p-3">
                  {/* имя сверху на всю ширину, кнопки справа от ника и меток */}
                  <div className="flex items-start gap-3">
                    <div className="relative shrink-0 pt-2">
                      <span
                        className="absolute left-1/2 top-0 h-2.5 w-6 -translate-x-1/2 rounded-t-full bg-holiday-cranberry"
                        aria-hidden="true"
                      />
                      <Avatar>
                        <AvatarFallback>
                          {participant.name.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span
                        className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border border-card"
                        style={{
                          background: TOY_COLORS[toyColor],
                        }}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-x-2">
                        <p className="min-w-0 flex-1 font-medium break-words">{participant.name}</p>
                        <time className="shrink-0 text-xs text-muted-foreground" dateTime={parseJoinedAt(participant.joinedAt)?.toISOString()}>
                          {formatJoinedAt(participant.joinedAt)}
                        </time>
                      </div>
                      {hasMeta || showCreatorActions ? (
                        <div className="mt-1 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            {participant.handle ? (
                              <p className="text-xs text-muted-foreground break-all">{participant.handle}</p>
                            ) : null}
                            {isOrganizer || participant.isOffline ? (
                              <div className={cn('flex flex-wrap gap-1', participant.handle && 'mt-1')}>
                                {isOrganizer ? (
                                  <span className="inline-flex items-center gap-1 rounded bg-secondary px-1.5 py-0.5 text-xs text-muted-foreground">
                                    <Star className="h-3 w-3" aria-hidden="true" />
                                    Организатор
                                  </span>
                                ) : null}
                                {participant.isOffline ? (
                                  <span className="inline-flex items-center gap-1 rounded bg-secondary px-1.5 py-0.5 text-xs text-muted-foreground">
                                    <Mail className="h-3 w-3" aria-hidden="true" />
                                    Оффлайн
                                  </span>
                                ) : null}
                              </div>
                            ) : null}
                          </div>
                          {showCreatorActions ? (
                            <div className="flex shrink-0 items-center gap-1">
                              {canRenameParticipant({
                                isCreator,
                                status: game.status,
                              }) ? (
                                <EditOfflineParticipantDialog
                                  gameId={game.id}
                                  participant={participant}
                                  onSuccess={loadGame}
                                />
                              ) : null}
                              {canManageOfflineParticipant({
                                isCreator,
                                status: game.status,
                                isOffline: participant.isOffline,
                              }) ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon-lg"
                                  className="min-h-11 min-w-11"
                                  aria-label={`Удалить ${participant.name}`}
                                  onClick={() => {
                                    void handleRemoveOffline(participant.id, participant.name);
                                  }}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              ) : null}
                              <ExclusionModal
                                gameId={game.id}
                                participant={participant}
                                allParticipants={game.participants}
                              />
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {isCompleted && isCreator && participant.isOffline ? (
                    <ResultsView gameId={game.id} participant={participant} />
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
