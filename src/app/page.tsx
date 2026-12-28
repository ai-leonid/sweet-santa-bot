'use client';

import { useEffect, useState, useRef } from 'react';
import { useTelegram } from '@/components/providers/telegram-provider';
import { getUserGames, createGame, joinGame } from '@/app/actions/game';
import { splitGamesByArchive } from '@/lib/game-access';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Loader2, Plus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppSettings } from '@/components/holiday/app-settings';
import { AchievementsDialog } from '@/components/holiday/achievements-dialog';
import { useHolidayTap } from '@/components/holiday/holiday-tap';
import { HolidayDecor } from '@/components/holiday/holiday-decor';
import { HomeGamesTitle, HomeHeader } from '@/components/holiday/home-header';
import { GameGiftCard } from '@/components/game/game-gift-card';
import {
  CREATE_FIRST_GAME,
  EMPTY_GAMES_TITLE,
  SUGGEST_TITLE,
  TITLE_PLACEHOLDER,
} from '@/lib/holiday/copy';
import { nextTitleSuggestion } from '@/lib/holiday/game-style';
import { useHoliday, useSecretsPage } from '@/components/providers/holiday-provider';

type HomeGames = NonNullable<Awaited<ReturnType<typeof getUserGames>>['games']>;

export default function Home() {
  const { user, webApp, isLoading: isAuthLoading, startParam, error } = useTelegram();
  const [games, setGames] = useState<HomeGames>([]);
  const [isLoadingGames, setIsLoadingGames] = useState(false);
  const [gamesLoadFailed, setGamesLoadFailed] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [newGameTitle, setNewGameTitle] = useState('');
  const [isJoinProcessing, setIsJoinProcessing] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [createdGameId, setCreatedGameId] = useState<string | null>(null);
  const router = useRouter();
  const { patchSecretsBlockers, tapSecret, noteCreatedTitle } = useHoliday();
  const postcardTap = useHolidayTap();
  useSecretsPage(user ? 'home' : 'none');

  // Use a ref to track if we've already attempted to join with this startParam
  // to prevent double submissions in React Strict Mode or re-renders
  const hasAttemptedJoin = useRef(false);
  const isCreatingRef = useRef(false);

  async function loadGames() {
    if (!webApp?.initData) return;
    setIsLoadingGames(true);
    setGamesLoadFailed(false);
    try {
      const result = await getUserGames(webApp.initData);
      if (result.success && result.games) {
        setGames(result.games);
      } else {
        setGamesLoadFailed(true);
        toast.error('Не удалось загрузить игры');
      }
    } catch {
      setGamesLoadFailed(true);
      toast.error('Ошибка загрузки игр');
    } finally {
      setIsLoadingGames(false);
    }
  }

  async function handleJoinGame(inviteCode: string) {
    if (!webApp?.initData) return;
    setIsJoinProcessing(true);

    const toastId = toast.loading('Присоединение к игре...');

    try {
      const result = await joinGame(webApp.initData, inviteCode);
      if (result.success && result.game) {
        toast.success('Открываем игру...', { id: toastId });
        router.push(`/game/${result.game.id}`);
      } else {
        toast.error(result.error || 'Не удалось присоединиться к игре', { id: toastId });
      }
    } catch {
      toast.error('Ошибка присоединения к игре', { id: toastId });
    } finally {
      setIsJoinProcessing(false);
    }
  }

  useEffect(() => {
    if (user && webApp) {
      loadGames();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, webApp]);

  useEffect(() => {
    if (user && webApp && startParam && !isJoinProcessing && !hasAttemptedJoin.current) {
      hasAttemptedJoin.current = true;
      handleJoinGame(startParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, webApp, startParam, isJoinProcessing]);

  useEffect(() => {
    patchSecretsBlockers({
      isFormOpen: isDialogOpen,
      isLoading: isLoadingGames || isJoinProcessing || isAuthLoading,
      hasError: Boolean(error),
    });
  }, [error, isAuthLoading, isDialogOpen, isJoinProcessing, isLoadingGames, patchSecretsBlockers]);

  useEffect(() => {
    if (!createdGameId) return;
    const timeout = window.setTimeout(() => setCreatedGameId(null), 700);
    return () => window.clearTimeout(timeout);
  }, [createdGameId]);

  const handleCreateGame = async () => {
    if (!newGameTitle.trim() || !webApp?.initData || isCreatingRef.current) return;

    isCreatingRef.current = true;
    setIsCreating(true);
    try {
      const result = await createGame(webApp.initData, newGameTitle);
      if (result.success && result.game) {
        toast.success('Игра создана!');
        setNewGameTitle('');
        setIsDialogOpen(false);
        setCreatedGameId(result.game.id);
        noteCreatedTitle(result.game.title);
        loadGames();
      } else {
        toast.error(result.error || 'Не удалось создать игру');
      }
    } catch {
      toast.error('Не удалось создать игру');
    } finally {
      isCreatingRef.current = false;
      setIsCreating(false);
    }
  };

  if (isAuthLoading || isJoinProcessing) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!isAuthLoading && error) {
    return (
      <main className="container mx-auto p-4 max-w-md min-h-screen flex flex-col items-center justify-center text-center gap-2">
        <p className="text-lg font-medium">Не удалось войти</p>
        <p className="text-sm text-muted-foreground">{error}</p>
      </main>
    );
  }

  return (
    <main className="relative z-10 container mx-auto px-4 pb-4 pt-10 max-w-md min-h-screen flex flex-col gap-3">
      <HolidayDecor />
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2">
        <HomeHeader firstName={user?.firstName} />
        <div className="mt-1 flex shrink-0 items-center gap-2">
          <AppSettings />
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button size="icon-lg" aria-label="Создать игру">
                <Plus className="h-4 w-4" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Создать игру</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 py-4">
                <Input
                  placeholder={TITLE_PLACEHOLDER}
                  value={newGameTitle}
                  maxLength={80}
                  onChange={(e) => setNewGameTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateGame();
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 w-full"
                  onClick={() => setNewGameTitle(nextTitleSuggestion(newGameTitle))}
                >
                  {SUGGEST_TITLE}
                </Button>
              </div>
              <DialogFooter>
                <Button className="min-h-11" onClick={handleCreateGame} disabled={isCreating}>
                  {isCreating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Создать
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        <HomeGamesTitle />
      </header>

      {isLoadingGames ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : gamesLoadFailed ? (
        <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground gap-3">
          <p>Не удалось загрузить игры.</p>
          <Button variant="outline" className="min-h-11" onClick={() => loadGames()}>
            Повторить
          </Button>
        </div>
      ) : games && games.length > 0 ? (
        <HomeGameLists
          games={games}
          createdGameId={createdGameId}
        />
      ) : (
        <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground gap-3">
          <img src="/holiday/empty-mailbox.svg" alt="" width={160} height={120} />
          <p>{EMPTY_GAMES_TITLE}</p>
          <Button className="min-h-11" onClick={() => setIsDialogOpen(true)}>
            {CREATE_FIRST_GAME}
          </Button>
        </div>
      )}

      <AchievementsDialog />

      <footer className="mt-auto pt-4 text-center">
        <button
          type="button"
          className="holidayTap min-h-11 px-3 text-sm text-muted-foreground"
          onClick={() => tapSecret('postcard')}
          {...postcardTap.tapProps}
        >
          Sweet Santa
        </button>
      </footer>
    </main>
  );
}

function HomeGameLists({
  games,
  createdGameId,
}: {
  games: HomeGames;
  createdGameId: string | null;
}) {
  const { active, archived } = splitGamesByArchive(games);

  return (
    <div className="grid gap-4">
      {active.length > 0 ? (
        <div className="grid gap-4">
          {active.map((game) => (
            <Link key={game.id} href={`/game/${game.id}`} className="block">
              <GameGiftCard
                gameId={game.id}
                title={game.title}
                status={game.status}
                participantsCount={game._count.participants}
                animateRibbon={createdGameId === game.id}
              />
            </Link>
          ))}
        </div>
      ) : (
        <p className="py-4 text-center text-sm text-muted-foreground">
          Активных игр нет. Старые лежат в архиве.
        </p>
      )}

      {archived.length > 0 ? (
        <section className="grid gap-3 pt-2">
          <h2 className="text-lg font-semibold">Архив</h2>
          <div className="grid gap-4">
            {archived.map((game) => (
              <Link key={game.id} href={`/game/${game.id}`} className="block">
                <GameGiftCard
                  gameId={game.id}
                  title={game.title}
                  status={game.status}
                  participantsCount={game._count.participants}
                  archived
                />
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
