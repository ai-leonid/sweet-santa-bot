import { timingSafeEqual } from 'crypto';

export function isWebhookSecretValid(
  headerValue: string | null | undefined,
  expectedSecret: string,
): boolean {
  if (!expectedSecret || !headerValue) return false;
  const left = Buffer.from(headerValue);
  const right = Buffer.from(expectedSecret);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
