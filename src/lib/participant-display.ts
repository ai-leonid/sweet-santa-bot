const INVISIBLE_CHARS = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;

export function sanitizePersonName(value: string | null | undefined): string {
  if (!value) return '';
  return value.replace(INVISIBLE_CHARS, '').replace(/\s+/g, ' ').trim();
}

export function telegramFullName(
  firstName: string | null | undefined,
  lastName: string | null | undefined,
): string {
  return sanitizePersonName([firstName, lastName].filter(Boolean).join(' '));
}

function shortParticipantId(participantId: string): string {
  const compact = participantId.replace(/-/g, '');
  return compact.slice(-8) || participantId;
}

export function participantHandle(input: {
  username: string | null | undefined;
  telegramId: string | null | undefined;
  participantId: string;
  isOffline: boolean;
}): string {
  const username = sanitizePersonName(input.username);
  if (!input.isOffline && username) return `@${username.replace(/^@/, '')}`;
  if (!input.isOffline && input.telegramId) return `id ${input.telegramId}`;
  return `id ${shortParticipantId(input.participantId)}`;
}

function fallbackDisplayName(input: {
  username: string | null | undefined;
  telegramId: string | null | undefined;
  participantId: string;
  isOffline: boolean;
}): string {
  return participantHandle(input);
}

function isAutoStoredName(input: {
  storedName: string;
  firstName: string | null | undefined;
  lastName: string | null | undefined;
  username: string | null | undefined;
}): boolean {
  const stored = sanitizePersonName(input.storedName);
  if (!stored) return true;
  const first = sanitizePersonName(input.firstName);
  const full = telegramFullName(input.firstName, input.lastName);
  const username = sanitizePersonName(input.username);
  return stored === first || stored === full || stored === username || stored === 'Anonymous' || stored === 'Player';
}

export function resolveParticipantDisplayName(input: {
  storedName: string;
  firstName: string | null | undefined;
  lastName: string | null | undefined;
  username: string | null | undefined;
  telegramId: string | null | undefined;
  isOffline: boolean;
  participantId: string;
}): string {
  if (input.isOffline) {
    return sanitizePersonName(input.storedName) || fallbackDisplayName(input);
  }

  if (!isAutoStoredName(input)) {
    return sanitizePersonName(input.storedName) || fallbackDisplayName(input);
  }

  return telegramFullName(input.firstName, input.lastName) || fallbackDisplayName(input);
}

export function participantCaption(name: string, handle: string): string {
  return `${name} · ${handle}`;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function parseJoinedAt(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

export function formatJoinedAt(value: Date | string | null | undefined): string {
  const date = parseJoinedAt(value);
  if (!date) return '';
  return `${pad2(date.getDate())}.${pad2(date.getMonth() + 1)} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function toLobbyParticipantView(input: {
  id: string;
  gameId: string;
  userId: string | null;
  name: string;
  isOffline: boolean;
  createdAt: Date | string;
  user?: {
    firstName: string | null;
    lastName: string | null;
    username: string | null;
    telegramId: string;
  } | null;
}): {
  id: string;
  gameId: string;
  userId: string | null;
  name: string;
  handle: string;
  joinedAt: Date | string;
  isOffline: boolean;
} {
  const handle = participantHandle({
    username: input.user?.username,
    telegramId: input.user?.telegramId,
    participantId: input.id,
    isOffline: input.isOffline,
  });
  return {
    id: input.id,
    gameId: input.gameId,
    userId: input.userId,
    name: resolveParticipantDisplayName({
      storedName: input.name,
      firstName: input.user?.firstName,
      lastName: input.user?.lastName,
      username: input.user?.username,
      telegramId: input.user?.telegramId,
      isOffline: input.isOffline,
      participantId: input.id,
    }),
    handle,
    joinedAt: input.createdAt instanceof Date ? input.createdAt.toISOString() : input.createdAt,
    isOffline: input.isOffline,
  };
}
