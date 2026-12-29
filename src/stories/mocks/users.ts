export type MockUser = {
  id: string;
  telegramId: string;
  username: string | null;
  firstName: string | null;
  lastName: string | null;
  telegramChatId: string | null;
  createdAt: Date;
};

export const CREATOR_USER: MockUser = {
  id: 'user-creator',
  telegramId: '1001',
  username: 'john',
  firstName: 'John',
  lastName: 'Ilin',
  telegramChatId: null,
  createdAt: new Date('2026-12-01T10:00:00.000Z'),
};

export const GUEST_USER: MockUser = {
  id: 'user-guest',
  telegramId: '1002',
  username: 'maria',
  firstName: 'Мария',
  lastName: 'Санта',
  telegramChatId: null,
  createdAt: new Date('2026-12-01T10:00:00.000Z'),
};

export const EXTRA_USER: MockUser = {
  id: 'user-extra',
  telegramId: '1003',
  username: 'petr',
  firstName: 'Петр',
  lastName: null,
  telegramChatId: null,
  createdAt: new Date('2026-12-01T10:00:00.000Z'),
};

export const HOST_USER: MockUser = {
  id: 'user-host',
  telegramId: '1004',
  username: 'olga',
  firstName: 'Ольга',
  lastName: 'Хост',
  telegramChatId: null,
  createdAt: new Date('2026-12-01T10:00:00.000Z'),
};

export const MOCK_USERS: MockUser[] = [CREATOR_USER, GUEST_USER, EXTRA_USER, HOST_USER];

export function findMockUser(userId: string): MockUser | undefined {
  return MOCK_USERS.find((user) => user.id === userId);
}
