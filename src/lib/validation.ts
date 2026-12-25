import * as z from 'zod';

const titleSchema = z.string().trim().min(1).max(80);
const offlineNameSchema = z.string().trim().min(1).max(40);
const idSchema = z.string().trim().min(1);
const inviteCodeSchema = z.string().trim().min(1).transform((value) => value.toUpperCase());

function parseWith<T>(schema: z.ZodType<T>, value: string, error: string) {
  const parsed = schema.safeParse(value);
  if (!parsed.success) return { ok: false as const, error };
  return { ok: true as const, value: parsed.data };
}

export function parseTitle(value: string) {
  return parseWith(titleSchema, value, 'Invalid game title');
}

export function parseOfflineName(value: string) {
  return parseWith(offlineNameSchema, value, 'Invalid participant name');
}

export function parseId(value: string) {
  return parseWith(idSchema, value, 'Invalid id');
}

export function parseInviteCode(value: string) {
  return parseWith(inviteCodeSchema, value, 'Invalid invite code');
}
