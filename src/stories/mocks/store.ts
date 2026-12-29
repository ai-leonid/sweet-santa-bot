import { findDrawAssignment } from '@/lib/draw-assignment';
import {
  canArchiveGame,
  canManageOfflineParticipant,
  canRenameGame,
  canRenameParticipant,
  toLobbyGame,
  type LobbyGame,
} from '@/lib/game-access';
import {
  resolveParticipantDisplayName,
  toLobbyParticipantView,
} from '@/lib/participant-display';
import type { HolidaySyncPayload } from '@/lib/holiday/progress';
import { parseId, parseOfflineName, parseTitle } from '@/lib/validation';
import {
  CREATOR_USER,
  EXTRA_USER,
  GUEST_USER,
  HOST_USER,
  findMockUser,
  type MockUser,
} from './users';

export type StoryScenario =
  | 'empty'
  | 'home-list'
  | 'home-archive'
  | 'auth-error'
  | 'games-load-error'
  | 'creator-draft-short'
  | 'creator-draft-ready'
  | 'creator-long-name'
  | 'creator-completed'
  | 'creator-archived'
  | 'participant-draft'
  | 'participant-completed'
  | 'game-missing'
  | 'game-load-error'
  | 'draw-error'
  | 'draw-impossible';

export type MockGame = {
  id: string;
  title: string;
  creatorId: string;
  status: 'DRAFT' | 'STARTED' | 'COMPLETED';
  inviteCode: string;
  createdAt: Date;
  archivedAt: Date | null;
};

export type MockParticipant = {
  id: string;
  gameId: string;
  userId: string | null;
  name: string;
  isOffline: boolean;
  createdAt: Date;
  receiverId: string | null;
};

export type MockExclusion = {
  id: string;
  gameId: string;
  whoId: string;
  whomId: string;
};

type StoreState = {
  scenario: StoryScenario;
  games: MockGame[];
  participants: MockParticipant[];
  exclusions: MockExclusion[];
  holiday: HolidaySyncPayload;
  failGamesLoad: boolean;
  failGameLoad: boolean;
  failDraw: boolean;
  impossibleDraw: boolean;
  nextId: number;
};

const JOINED_AT = new Date('2026-12-29T04:46:00.000Z');

let state: StoreState = emptyState('empty');

function emptyState(scenario: StoryScenario): StoreState {
  return {
    scenario,
    games: [],
    participants: [],
    exclusions: [],
    holiday: { found: [], mandarins: 0 },
    failGamesLoad: false,
    failGameLoad: false,
    failDraw: false,
    impossibleDraw: false,
    nextId: 1,
  };
}

function nextMockId(prefix: string): string {
  const id = `${prefix}-${state.nextId}`;
  state.nextId += 1;
  return id;
}

function userView(userId: string | null) {
  if (!userId) return null;
  const user = findMockUser(userId);
  if (!user) return null;
  return {
    firstName: user.firstName,
    lastName: user.lastName,
    username: user.username,
    telegramId: user.telegramId,
  };
}

function gameParticipants(gameId: string): MockParticipant[] {
  return state.participants
    .filter((participant) => participant.gameId === gameId)
    .slice()
    .sort((left, right) => left.name.localeCompare(right.name, 'ru'));
}

function requireGame(gameId: string): MockGame | undefined {
  return state.games.find((game) => game.id === gameId);
}

function addParticipant(input: {
  gameId: string;
  userId: string | null;
  name: string;
  isOffline: boolean;
}): MockParticipant {
  const participant: MockParticipant = {
    id: nextMockId('p'),
    gameId: input.gameId,
    userId: input.userId,
    name: input.name,
    isOffline: input.isOffline,
    createdAt: JOINED_AT,
    receiverId: null,
  };
  state.participants.push(participant);
  return participant;
}

function addGame(input: {
  id: string;
  title: string;
  creator: MockUser;
  status: MockGame['status'];
  archived?: boolean;
  members: Array<{ user?: MockUser; name?: string; offline?: boolean }>;
}): MockGame {
  const game: MockGame = {
    id: input.id,
    title: input.title,
    creatorId: input.creator.id,
    status: input.status,
    inviteCode: input.id.replace('game-', '').toUpperCase().slice(0, 8).padEnd(8, 'X'),
    createdAt: JOINED_AT,
    archivedAt: input.archived ? JOINED_AT : null,
  };
  state.games.push(game);
  for (const member of input.members) {
    addParticipant({
      gameId: game.id,
      userId: member.offline ? null : member.user?.id ?? null,
      name: member.name ?? member.user?.firstName ?? 'Игрок',
      isOffline: Boolean(member.offline),
    });
  }
  return game;
}

function assignReceivers(gameId: string) {
  const people = gameParticipants(gameId);
  const assignment = findDrawAssignment(
    people.map((person) => ({ id: person.id })),
    state.exclusions
      .filter((exclusion) => exclusion.gameId === gameId)
      .map((exclusion) => ({ whoId: exclusion.whoId, whomId: exclusion.whomId })),
    () => 0.2,
  );
  if (!assignment) return false;
  for (const pair of assignment) {
    const giver = state.participants.find((participant) => participant.id === pair.giverId);
    if (giver) giver.receiverId = pair.receiverId;
  }
  return true;
}

export function resetStoryStore(scenario: StoryScenario) {
  state = emptyState(scenario);
  state.failGamesLoad = scenario === 'games-load-error';
  state.failGameLoad = scenario === 'game-load-error';
  state.failDraw = scenario === 'draw-error';
  state.impossibleDraw = scenario === 'draw-impossible';

  if (scenario === 'empty' || scenario === 'auth-error' || scenario === 'games-load-error') {
    return;
  }

  if (scenario === 'home-list' || scenario === 'home-archive') {
    addGame({
      id: 'game-ready',
      title: 'Офисный обмен',
      creator: CREATOR_USER,
      status: 'DRAFT',
      members: [
        { user: CREATOR_USER, name: 'John Connor' },
        { user: GUEST_USER, name: 'Мария Санта' },
        { offline: true, name: 'участник 1' },
      ],
    });
    addGame({
      id: 'game-done',
      title: 'Семейный круг',
      creator: CREATOR_USER,
      status: 'COMPLETED',
      archived: scenario === 'home-archive',
      members: [
        { user: CREATOR_USER, name: 'John Connor' },
        { user: GUEST_USER, name: 'Мария Санта' },
        { user: EXTRA_USER, name: 'Петр' },
      ],
    });
    assignReceivers('game-done');
    if (scenario === 'home-archive') {
      const archived = requireGame('game-done');
      if (archived) archived.archivedAt = JOINED_AT;
    }
    return;
  }

  if (scenario === 'participant-draft' || scenario === 'participant-completed') {
    addGame({
      id: 'game-guest',
      title: 'Чужая вечеринка',
      creator: HOST_USER,
      status: scenario === 'participant-completed' ? 'COMPLETED' : 'DRAFT',
      members: [
        { user: HOST_USER, name: 'Ольга Хост' },
        { user: GUEST_USER, name: 'Мария Санта' },
        { user: EXTRA_USER, name: 'Петр' },
      ],
    });
    if (scenario === 'participant-completed') assignReceivers('game-guest');
    return;
  }

  if (scenario === 'creator-draft-short') {
    addGame({
      id: 'game-short',
      title: 'Пока мало людей',
      creator: CREATOR_USER,
      status: 'DRAFT',
      members: [
        { user: CREATOR_USER, name: 'John Connor' },
        { offline: true, name: 'участник 1' },
      ],
    });
    return;
  }

  const readyMembers = [
    { user: CREATOR_USER, name: scenario === 'creator-long-name' ? 'Очень длинное имя участника для проверки переноса' : 'John Connor' },
    { user: GUEST_USER, name: 'Мария Санта' },
    { offline: true, name: 'участник 1' },
  ];

  if (
    scenario === 'creator-draft-ready'
    || scenario === 'creator-long-name'
    || scenario === 'draw-error'
    || scenario === 'draw-impossible'
    || scenario === 'game-load-error'
  ) {
    addGame({
      id: 'game-ready',
      title: 'Офисный обмен',
      creator: CREATOR_USER,
      status: 'DRAFT',
      members: readyMembers,
    });
    if (scenario === 'draw-impossible') {
      const people = gameParticipants('game-ready');
      const first = people[0];
      const second = people[1];
      const third = people[2];
      if (first && second && third) {
        // каждый не может дарить остальным - раздача невозможна
        for (const who of people) {
          for (const whom of people) {
            if (who.id === whom.id) continue;
            state.exclusions.push({
              id: nextMockId('ex'),
              gameId: 'game-ready',
              whoId: who.id,
              whomId: whom.id,
            });
          }
        }
      }
    }
    return;
  }

  if (scenario === 'creator-completed' || scenario === 'creator-archived') {
    addGame({
      id: 'game-done',
      title: 'Семейный круг',
      creator: CREATOR_USER,
      status: 'COMPLETED',
      archived: scenario === 'creator-archived',
      members: [
        { user: CREATOR_USER, name: 'John Connor' },
        { user: GUEST_USER, name: 'Мария Санта' },
        { offline: true, name: 'участник 1' },
      ],
    });
    assignReceivers('game-done');
  }
}

export function getStoreScenario(): StoryScenario {
  return state.scenario;
}

export function createMockGame(user: MockUser, title: string) {
  const parsedTitle = parseTitle(title);
  if (!parsedTitle.ok) return { success: false as const, error: parsedTitle.error };

  const game = addGame({
    id: nextMockId('game'),
    title: parsedTitle.value,
    creator: user,
    status: 'DRAFT',
    members: [{ user, name: [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username || 'Anonymous' }],
  });
  return { success: true as const, game };
}

export function getMockUserGames(userId: string) {
  if (state.failGamesLoad) {
    return { success: false as const, error: 'Failed to fetch games' };
  }
  const games = state.games
    .filter((game) => state.participants.some((participant) => participant.gameId === game.id && participant.userId === userId))
    .slice()
    .sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime())
    .map((game) => ({
      ...game,
      _count: { participants: gameParticipants(game.id).length },
    }));
  return { success: true as const, games };
}

export function getMockGameDetails(userId: string, gameId: string): {
  success: boolean;
  game?: LobbyGame;
  error?: string;
  isCreator?: boolean;
} {
  if (state.failGameLoad) {
    return { success: false, error: 'Failed to fetch game details' };
  }
  const parsedGameId = parseId(gameId);
  if (!parsedGameId.ok) return { success: false, error: parsedGameId.error };

  const game = requireGame(parsedGameId.value);
  if (!game) return { success: false, error: 'Game not found' };

  const people = gameParticipants(game.id);
  if (!people.some((participant) => participant.userId === userId)) {
    return { success: false, error: 'You are not a participant of this game' };
  }

  return {
    success: true,
    game: toLobbyGame({
      game,
      participants: people.map((participant) => toLobbyParticipantView({
        ...participant,
        user: userView(participant.userId),
      })),
      actorUserId: userId,
    }),
    isCreator: game.creatorId === userId,
  };
}

export function addMockOfflineParticipant(userId: string, gameId: string, name: string) {
  const parsedName = parseOfflineName(name);
  if (!parsedName.ok) return { success: false as const, error: parsedName.error };
  const game = requireGame(gameId);
  if (!game) return { success: false as const, error: 'Game not found' };
  if (game.creatorId !== userId) return { success: false as const, error: 'Only creator can add offline participants' };
  if (game.status !== 'DRAFT') return { success: false as const, error: 'Game is not in DRAFT status' };

  const participant = addParticipant({
    gameId,
    userId: null,
    name: parsedName.value,
    isOffline: true,
  });
  return { success: true as const, participant };
}

export function updateMockParticipantName(userId: string, gameId: string, participantId: string, name: string) {
  const parsedName = parseOfflineName(name);
  if (!parsedName.ok) return { success: false as const, error: parsedName.error };
  const game = requireGame(gameId);
  if (!game) return { success: false as const, error: 'Game not found' };
  if (!canRenameParticipant({ isCreator: game.creatorId === userId, status: game.status })) {
    return { success: false as const, error: 'Permission denied' };
  }
  const participant = state.participants.find((item) => item.id === participantId && item.gameId === gameId);
  if (!participant) return { success: false as const, error: 'Participant not found' };
  participant.name = parsedName.value;
  return { success: true as const, participant };
}

export function removeMockOfflineParticipant(userId: string, gameId: string, participantId: string) {
  const game = requireGame(gameId);
  if (!game) return { success: false as const, error: 'Game not found' };
  const participant = state.participants.find((item) => item.id === participantId && item.gameId === gameId);
  if (!participant) return { success: false as const, error: 'Participant not found' };
  if (!canManageOfflineParticipant({
    isCreator: game.creatorId === userId,
    status: game.status,
    isOffline: participant.isOffline,
  })) {
    return { success: false as const, error: 'Permission denied' };
  }
  state.participants = state.participants.filter((item) => item.id !== participantId);
  state.exclusions = state.exclusions.filter((item) => item.whoId !== participantId && item.whomId !== participantId);
  return { success: true as const };
}

export function updateMockGameTitle(userId: string, gameId: string, title: string) {
  const parsedTitle = parseTitle(title);
  if (!parsedTitle.ok) return { success: false as const, error: parsedTitle.error };
  const game = requireGame(gameId);
  if (!game) return { success: false as const, error: 'Game not found' };
  if (!canRenameGame(game.creatorId === userId)) {
    return { success: false as const, error: 'Only creator can rename the game' };
  }
  game.title = parsedTitle.value;
  return { success: true as const, game };
}

export function setMockGameArchived(userId: string, gameId: string, archived: boolean) {
  const game = requireGame(gameId);
  if (!game) return { success: false as const, error: 'Game not found' };
  if (!canArchiveGame({ isCreator: game.creatorId === userId, status: game.status })) {
    return { success: false as const, error: 'Permission denied' };
  }
  game.archivedAt = archived ? new Date() : null;
  return { success: true as const, archivedAt: game.archivedAt };
}

export function runMockDraw(userId: string, gameId: string) {
  if (state.failDraw) return { success: false as const, error: 'Failed to run draw' };
  const game = requireGame(gameId);
  if (!game) return { success: false as const, error: 'Game not found' };
  if (game.creatorId !== userId) return { success: false as const, error: 'Only creator can start the draw' };
  if (game.status !== 'DRAFT') return { success: false as const, error: 'Game is not in DRAFT status' };
  const people = gameParticipants(gameId);
  if (people.length < 3) return { success: false as const, error: 'Need at least 3 participants to play' };
  if (state.impossibleDraw || !assignReceivers(gameId)) {
    return { success: false as const, error: 'Cannot find a valid assignment with current exclusions' };
  }
  game.status = 'COMPLETED';
  return { success: true as const };
}

export function getMockParticipantResult(userId: string, gameId: string, participantId: string) {
  const game = requireGame(gameId);
  if (!game) return { success: false as const, error: 'Game not found' };
  if (game.status !== 'COMPLETED') return { success: false as const, error: 'Game not completed yet' };

  const participant = state.participants.find((item) => item.id === participantId && item.gameId === gameId);
  if (!participant) return { success: false as const, error: 'Participant not found' };

  const isOwn = participant.userId === userId;
  const isCreatorOffline = game.creatorId === userId && participant.isOffline;
  if (!isOwn && !isCreatorOffline) {
    return { success: false as const, error: 'Permission denied' };
  }
  if (!participant.receiverId) {
    return { success: false as const, error: 'No giftee assigned (Error)' };
  }
  const receiver = state.participants.find((item) => item.id === participant.receiverId);
  if (!receiver) return { success: false as const, error: 'No giftee assigned (Error)' };

  return {
    success: true as const,
    receiver: {
      name: resolveParticipantDisplayName({
        storedName: receiver.name,
        firstName: userView(receiver.userId)?.firstName,
        lastName: userView(receiver.userId)?.lastName,
        username: userView(receiver.userId)?.username,
        telegramId: userView(receiver.userId)?.telegramId,
        isOffline: receiver.isOffline,
        participantId: receiver.id,
      }),
    },
  };
}

export function getMockExclusions(userId: string, gameId: string, participantId: string) {
  const game = requireGame(gameId);
  if (!game) return { success: false as const, error: 'Game not found' };
  if (game.creatorId !== userId) return { success: false as const, error: 'Permission denied' };

  const exclusions = state.exclusions
    .filter((exclusion) => exclusion.gameId === gameId && exclusion.whoId === participantId)
    .map((exclusion) => {
      const whom = state.participants.find((participant) => participant.id === exclusion.whomId);
      return {
        ...exclusion,
        whom: { name: whom?.name ?? 'Участник' },
      };
    });
  return { success: true as const, exclusions };
}

export function addMockExclusion(
  userId: string,
  gameId: string,
  whoId: string,
  whomId: string,
  mutual = false,
) {
  const game = requireGame(gameId);
  if (!game) return { success: false as const, error: 'Game not found' };
  if (game.creatorId !== userId) return { success: false as const, error: 'Permission denied' };
  if (game.status !== 'DRAFT') return { success: false as const, error: 'Game is not in DRAFT status' };
  if (whoId === whomId) return { success: false as const, error: 'Cannot exclude self' };

  const exists = state.exclusions.find((item) => item.gameId === gameId && item.whoId === whoId && item.whomId === whomId);
  const exclusion = exists ?? {
    id: nextMockId('ex'),
    gameId,
    whoId,
    whomId,
  };
  if (!exists) state.exclusions.push(exclusion);

  let mutualExclusion: MockExclusion | undefined;
  if (mutual) {
    const reverse = state.exclusions.find((item) => item.gameId === gameId && item.whoId === whomId && item.whomId === whoId);
    mutualExclusion = reverse ?? {
      id: nextMockId('ex'),
      gameId,
      whoId: whomId,
      whomId: whoId,
    };
    if (!reverse) state.exclusions.push(mutualExclusion);
  }

  return { success: true as const, exclusion, mutualExclusion };
}

export function removeMockExclusion(userId: string, exclusionId: string) {
  const exclusion = state.exclusions.find((item) => item.id === exclusionId);
  if (!exclusion) return { success: false as const, error: 'Exclusion not found' };
  const game = requireGame(exclusion.gameId);
  if (!game || game.creatorId !== userId) return { success: false as const, error: 'Permission denied' };
  state.exclusions = state.exclusions.filter((item) => item.id !== exclusionId);
  return { success: true as const };
}

export function getMockHolidayProgress(): HolidaySyncPayload {
  return {
    found: [...state.holiday.found],
    mandarins: state.holiday.mandarins,
  };
}

export function saveMockHolidayProgress(payload: HolidaySyncPayload): HolidaySyncPayload {
  state.holiday = {
    found: [...payload.found],
    mandarins: payload.mandarins,
  };
  return state.holiday;
}

export function seedHolidayFound() {
  state.holiday = {
    found: ['santa', 'blizzard', 'cookie'],
    mandarins: 2,
  };
}
