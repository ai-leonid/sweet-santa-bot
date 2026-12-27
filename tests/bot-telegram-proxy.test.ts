import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createTelegramApiFetch,
  parseTelegramHttpProxies,
  pickTelegramRoute,
} from '../src/lib/bot/telegram-proxy';

describe('parseTelegramHttpProxies', () => {
  it('returns an empty list for a blank value', () => {
    assert.deepEqual(parseTelegramHttpProxies(undefined), []);
    assert.deepEqual(parseTelegramHttpProxies(''), []);
    assert.deepEqual(parseTelegramHttpProxies('  ,  '), []);
  });

  it('splits a comma-separated list of http proxy urls', () => {
    assert.deepEqual(
      parseTelegramHttpProxies(' http://127.0.0.1:8080, https://user:pass@10.0.0.2:3128 '),
      ['http://127.0.0.1:8080', 'https://user:pass@10.0.0.2:3128'],
    );
  });

  it('skips values that are not http proxy urls', () => {
    assert.deepEqual(
      parseTelegramHttpProxies('socks5://127.0.0.1:1080, not-a-url, http://ok:8080'),
      ['http://ok:8080'],
    );
  });
});

describe('pickTelegramRoute', () => {
  it('goes direct when the proxy list is empty', async () => {
    const probed: string[] = [];
    const route = await pickTelegramRoute([], async (url) => {
      probed.push(url);
      return true;
    });
    assert.deepEqual(route, { kind: 'direct' });
    assert.deepEqual(probed, []);
  });

  it('picks the first proxy that responds', async () => {
    const route = await pickTelegramRoute(
      ['http://dead:1', 'http://live:2', 'http://later:3'],
      async (url) => url === 'http://live:2',
    );
    assert.deepEqual(route, { kind: 'proxy', url: 'http://live:2' });
  });

  it('falls back to direct when no proxy responds', async () => {
    const route = await pickTelegramRoute(
      ['http://dead:1', 'http://dead:2'],
      async () => false,
    );
    assert.deepEqual(route, { kind: 'direct' });
  });
});

describe('createTelegramApiFetch', () => {
  it('sends requests directly when no proxies are configured', async () => {
    const used: string[] = [];
    const telegramFetch = createTelegramApiFetch({
      getProxyUrls: () => [],
      probe: async () => true,
      request: async (_input, _init, route) => {
        used.push(route.kind === 'direct' ? 'direct' : route.url);
        return new Response('ok');
      },
    });

    const response = await telegramFetch('https://api.telegram.org/botTOKEN/getMe');
    assert.equal(await response.text(), 'ok');
    assert.deepEqual(used, ['direct']);
  });

  it('uses the first working proxy from the list', async () => {
    const used: string[] = [];
    const telegramFetch = createTelegramApiFetch({
      getProxyUrls: () => ['http://dead:1', 'http://live:2'],
      probe: async (url) => url === 'http://live:2',
      request: async (_input, _init, route) => {
        used.push(route.kind === 'direct' ? 'direct' : route.url);
        return new Response('ok');
      },
    });

    await telegramFetch('https://api.telegram.org/botTOKEN/getMe');
    assert.deepEqual(used, ['http://live:2']);
  });

  it('falls back to direct when every proxy is silent', async () => {
    const used: string[] = [];
    const telegramFetch = createTelegramApiFetch({
      getProxyUrls: () => ['http://dead:1'],
      probe: async () => false,
      request: async (_input, _init, route) => {
        used.push(route.kind === 'direct' ? 'direct' : route.url);
        return new Response('ok');
      },
    });

    await telegramFetch('https://api.telegram.org/botTOKEN/getMe');
    assert.deepEqual(used, ['direct']);
  });

  it('retries through the next working route when the selected proxy fails', async () => {
    let isFirstAlive = true;
    const used: string[] = [];
    const telegramFetch = createTelegramApiFetch({
      getProxyUrls: () => ['http://first:1', 'http://second:2'],
      probe: async (url) => {
        if (url === 'http://first:1') return isFirstAlive;
        return url === 'http://second:2';
      },
      request: async (_input, _init, route) => {
        const key = route.kind === 'direct' ? 'direct' : route.url;
        used.push(key);
        if (key === 'http://first:1') {
          isFirstAlive = false;
          throw new Error('proxy down');
        }
        return new Response('ok');
      },
    });

    const response = await telegramFetch('https://api.telegram.org/botTOKEN/getMe');
    assert.equal(await response.text(), 'ok');
    assert.deepEqual(used, ['http://first:1', 'http://second:2']);
  });

  it('falls back to direct when the last proxy fails during a request', async () => {
    let isProxyAlive = true;
    const used: string[] = [];
    const telegramFetch = createTelegramApiFetch({
      getProxyUrls: () => ['http://only:1'],
      probe: async () => isProxyAlive,
      request: async (_input, _init, route) => {
        const key = route.kind === 'direct' ? 'direct' : route.url;
        used.push(key);
        if (key === 'http://only:1') {
          isProxyAlive = false;
          throw new Error('proxy down');
        }
        return new Response('ok');
      },
    });

    const response = await telegramFetch('https://api.telegram.org/botTOKEN/getMe');
    assert.equal(await response.text(), 'ok');
    assert.deepEqual(used, ['http://only:1', 'direct']);
  });
});
