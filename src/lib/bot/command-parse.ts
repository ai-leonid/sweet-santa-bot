const INVITE_CODE_RE = /^[0-9A-Fa-f]{8}$/;

export type ParsedBotCommand = {
  command: string;
  args: string;
};

export type StartPayload =
  | { kind: 'plain' }
  | { kind: 'invite'; inviteCode: string };

export function parseBotCommand(text: string): ParsedBotCommand | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith('/')) return null;

  const space = trimmed.search(/\s/);
  const head = space === -1 ? trimmed.slice(1) : trimmed.slice(1, space);
  const args = space === -1 ? '' : trimmed.slice(space).trim();
  const command = head.split('@')[0]?.toLowerCase() ?? '';
  if (!command) return null;
  return { command, args };
}

export function parseStartPayload(payload: string | undefined): StartPayload {
  const value = payload?.trim() ?? '';
  if (!value) return { kind: 'plain' };
  if (!INVITE_CODE_RE.test(value)) return { kind: 'plain' };
  return { kind: 'invite', inviteCode: value.toUpperCase() };
}

export function parseBareInviteCode(text: string): string | null {
  const value = text.trim();
  if (!INVITE_CODE_RE.test(value)) return null;
  return value.toUpperCase();
}

export function parseGameIndex(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const index = Number.parseInt(trimmed, 10);
  if (!Number.isInteger(index) || index < 1) return null;
  return index;
}
