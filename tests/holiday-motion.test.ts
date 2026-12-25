import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  isMotionMode,
  motionStorageKey,
  readMotionPreference,
  resolveMotion,
  writeMotionPreference,
} from '../src/lib/holiday/motion';

describe('resolveMotion', () => {
  it('учитывает ограничения устройства и выбор игрока', () => {
    assert.equal(resolveMotion('full', true, true), 'off');
    assert.equal(resolveMotion('full', false, false), 'off');
    assert.equal(resolveMotion('light', false, true), 'light');
    assert.equal(resolveMotion('off', false, true), 'off');
    assert.equal(resolveMotion('full', false, true), 'full');
  });
});

describe('motion storage', () => {
  it('отличает допустимые режимы от мусора', () => {
    assert.equal(isMotionMode('full'), true);
    assert.equal(isMotionMode('light'), true);
    assert.equal(isMotionMode('off'), true);
    assert.equal(isMotionMode('party'), false);
    assert.equal(isMotionMode(null), false);
  });

  it('строит ключ по user.id без initData', () => {
    assert.equal(motionStorageKey('user-1'), 'sweet-santa:holiday:motion:v1:user-1');
  });

  it('читает сохраненный выбор и падает на full при мусоре', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
    };

    assert.equal(writeMotionPreference('user-1', 'light', storage), true);
    assert.equal(readMotionPreference('user-1', storage), 'light');

    store.set(motionStorageKey('user-1'), 'broken');
    assert.equal(readMotionPreference('user-1', storage), 'full');
  });

  it('не падает, если хранилище недоступно', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
    };

    assert.equal(readMotionPreference('user-1', broken), 'full');
    assert.equal(writeMotionPreference('user-1', 'off', broken), false);
    assert.equal(readMotionPreference('user-1', null), 'full');
  });
});
