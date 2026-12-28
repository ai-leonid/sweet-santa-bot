import type { Agent } from 'http';
import { HttpsProxyAgent } from 'https-proxy-agent';
import nodeFetch, { type RequestInit as NodeFetchRequestInit } from 'node-fetch';

export type TelegramProxyRoute =
  | { kind: 'direct' }
  | { kind: 'proxy'; url: string };

export type TelegramApiFetch = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

export type TelegramApiFetchDeps = {
  getProxyUrls: () => string[];
  probe: (proxyUrl: string) => Promise<boolean>;
  request: (
    input: RequestInfo | URL,
    init: RequestInit | undefined,
    route: TelegramProxyRoute,
  ) => Promise<Response>;
};

const TELEGRAM_PROBE_URL = 'https://api.telegram.org';
const PROXY_PROBE_TIMEOUT_MS = 5000;
const PROXY_AGENT_TIMEOUT_MS = 60_000;

const proxyAgents = new Map<string, HttpsProxyAgent<string>>();

export function parseTelegramHttpProxies(raw: string | undefined): string[] {
  if (!raw) return [];

  const seen = new Set<string>();
  const proxies: string[] = [];

  for (const part of raw.split(',')) {
    const value = part.trim();
    if (!value || seen.has(value)) continue;

    let parsed: URL;
    try {
      parsed = new URL(value);
    } catch {
      continue;
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') continue;
    if (!parsed.hostname) continue;

    seen.add(value);
    proxies.push(value);
  }

  return proxies;
}

export async function pickTelegramRoute(
  proxies: string[],
  probe: (proxyUrl: string) => Promise<boolean>,
): Promise<TelegramProxyRoute> {
  for (const url of proxies) {
    try {
      if (await probe(url)) {
        return { kind: 'proxy', url };
      }
    } catch {
      // молчащий прокси пропускаем и смотрим следующий
    }
  }

  return { kind: 'direct' };
}

export function createTelegramApiFetch(
  overrides: Partial<TelegramApiFetchDeps> = {},
): TelegramApiFetch {
  const deps: TelegramApiFetchDeps = {
    getProxyUrls: () => parseTelegramHttpProxies(process.env.TELEGRAM_HTTP_PROXY),
    probe: probeTelegramProxy,
    request: requestTelegramApi,
    ...overrides,
  };

  let cachedRoute: TelegramProxyRoute | null = null;

  const telegramFetch: TelegramApiFetch = async (input, init) => {
    throwIfAborted(init);

    const skipped = new Set<string>();
    let lastError: unknown;

    for (;;) {
      const route = await resolveRoute(deps, cachedRoute, skipped);
      const key = routeKey(route);
      if (skipped.has(key)) {
        throw lastError instanceof Error ? lastError : new Error('Telegram request failed');
      }

      try {
        const response = await deps.request(input, init, route);
        if (!cachedRoute || routeKey(cachedRoute) !== key) {
          console.log(`Telegram API route: ${describeRoute(route)}`);
        }
        cachedRoute = route;
        return response;
      } catch (error) {
        if (isAbortError(error, init)) throw error;

        lastError = error;
        skipped.add(key);
        cachedRoute = null;

        if (route.kind === 'proxy') {
          console.error(`Telegram proxy ${redactProxyUrl(route.url)} failed, trying next route`);
          continue;
        }

        throw error;
      }
    }
  };

  return telegramFetch;
}

async function resolveRoute(
  deps: TelegramApiFetchDeps,
  cachedRoute: TelegramProxyRoute | null,
  skipped: Set<string>,
): Promise<TelegramProxyRoute> {
  if (cachedRoute && skipped.size === 0) {
    return cachedRoute;
  }

  const proxies = deps.getProxyUrls().filter((url) => !skipped.has(url));
  return pickTelegramRoute(proxies, deps.probe);
}

async function probeTelegramProxy(proxyUrl: string): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROXY_PROBE_TIMEOUT_MS);

  try {
    const response = await nodeFetch(TELEGRAM_PROBE_URL, {
      method: 'GET',
      agent: getProxyAgent(proxyUrl),
      signal: controller.signal,
      compress: true,
    });
    // любой http-ответ значит, что прокси достучался до telegram
    return response.status > 0;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function requestTelegramApi(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
  route: TelegramProxyRoute,
): Promise<Response> {
  const fetchInit: NodeFetchRequestInit = {
    method: init?.method,
    headers: init?.headers as NodeFetchRequestInit['headers'],
    body: init?.body as NodeFetchRequestInit['body'],
    signal: init?.signal as NodeFetchRequestInit['signal'],
    compress: true,
  };

  if (route.kind === 'proxy') {
    fetchInit.agent = getProxyAgent(route.url);
  } else if (isAgentInit(init)) {
    fetchInit.agent = init.agent;
  }

  const response = await nodeFetch(toFetchUrl(input), fetchInit);
  return response as unknown as Response;
}

function getProxyAgent(proxyUrl: string): HttpsProxyAgent<string> {
  const cached = proxyAgents.get(proxyUrl);
  if (cached) return cached;

  const agent = new HttpsProxyAgent(proxyUrl, {
    timeout: PROXY_AGENT_TIMEOUT_MS,
    keepAlive: true,
  });
  proxyAgents.set(proxyUrl, agent);
  return agent;
}

function toFetchUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.toString();
  return input.url;
}

function routeKey(route: TelegramProxyRoute): string {
  return route.kind === 'direct' ? 'direct' : route.url;
}

function describeRoute(route: TelegramProxyRoute): string {
  return route.kind === 'direct' ? 'direct' : redactProxyUrl(route.url);
}

function redactProxyUrl(raw: string): string {
  try {
    const url = new URL(raw);
    if (url.username) url.username = '***';
    if (url.password) url.password = '***';
    return url.toString();
  } catch {
    return 'invalid-proxy';
  }
}

function throwIfAborted(init: RequestInit | undefined): void {
  if (init?.signal?.aborted) {
    throw new DOMException('The operation was aborted.', 'AbortError');
  }
}

function isAbortError(error: unknown, init: RequestInit | undefined): boolean {
  if (init?.signal?.aborted) return true;
  return error instanceof Error && error.name === 'AbortError';
}

function isAgentInit(
  init: RequestInit | undefined,
): init is RequestInit & { agent?: Agent | ((parsedUrl: URL) => Agent) } {
  return Boolean(init && 'agent' in init);
}
