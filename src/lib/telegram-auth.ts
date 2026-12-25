import crypto from 'crypto';

interface UserData {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  is_premium?: boolean;
}

interface ValidatedData {
  user: UserData;
  auth_date: number;
  query_id?: string;
  hash: string;
}

const AUTH_DATE_MAX_AGE_SEC = 86400;
const AUTH_DATE_MAX_FUTURE_SEC = 60;

function hashesEqual(left: string, right: string): boolean {
  const a = Buffer.from(left, 'hex');
  const b = Buffer.from(right, 'hex');
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function parseTelegramUser(userStr: string): UserData | null {
  try {
    const user = JSON.parse(userStr) as unknown;
    if (!user || typeof user !== 'object') return null;
    const record = user as Record<string, unknown>;
    if (typeof record.id !== 'number') return null;
    if (typeof record.first_name !== 'string' || record.first_name.length === 0) return null;
    return {
      id: record.id,
      first_name: record.first_name,
      last_name: typeof record.last_name === 'string' ? record.last_name : undefined,
      username: typeof record.username === 'string' ? record.username : undefined,
      language_code: typeof record.language_code === 'string' ? record.language_code : undefined,
      is_premium: typeof record.is_premium === 'boolean' ? record.is_premium : undefined,
    };
  } catch {
    return null;
  }
}

function parseAuthDate(authDateStr: string): number | null {
  const authDate = Number.parseInt(authDateStr, 10);
  if (!Number.isFinite(authDate)) return null;
  const now = Math.floor(Date.now() / 1000);
  if (now - authDate > AUTH_DATE_MAX_AGE_SEC) return null;
  if (authDate - now > AUTH_DATE_MAX_FUTURE_SEC) return null;
  return authDate;
}

function buildValidatedData(
  urlParams: URLSearchParams,
  hash: string,
): ValidatedData | null {
  const userStr = urlParams.get('user');
  const authDateStr = urlParams.get('auth_date');
  if (!userStr || !authDateStr) return null;

  const user = parseTelegramUser(userStr);
  const authDate = parseAuthDate(authDateStr);
  if (!user || authDate === null) return null;

  return {
    ...Object.fromEntries(urlParams.entries()),
    user,
    auth_date: authDate,
    hash,
  };
}

export function validateTelegramWebAppData(initData: string): ValidatedData | null {
  const tokensRaw = (process.env.TELEGRAM_BOT_TOKENS || process.env.TELEGRAM_BOT_TOKEN || '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  const urlParams = new URLSearchParams(initData);
  const hash = urlParams.get('hash');

  if (!hash) {
    return null;
  }

  urlParams.delete('hash');

  const params: string[] = [];
  for (const [key, value] of urlParams.entries()) {
    params.push(`${key}=${value}`);
  }

  params.sort();

  const dataCheckString = params.join('\n');

  if (tokensRaw.length > 0) {
    for (const token of tokensRaw) {
      const secretKey = crypto.createHmac('sha256', 'WebAppData').update(token).digest();
      const calculatedHash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');
      if (hashesEqual(calculatedHash, hash)) {
        return buildValidatedData(urlParams, hash);
      }
    }
  }

  const canBypass =
    process.env.NODE_ENV === 'development' &&
    process.env.ALLOW_DEV_NO_TELEGRAM_AUTH === 'true';

  if (canBypass) {
    return buildValidatedData(urlParams, hash || '');
  }

  return null;
}
