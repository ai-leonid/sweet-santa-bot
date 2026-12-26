import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_SOUND_PREFS,
  readSoundPreference,
  fadeSfxVolume,
  holidaySfxSrc,
  shouldPlayMusic,
  shouldPlaySfx,
  sfxForSecretOverlay,
  soundStorageKey,
  writeSoundPreference,
} from '../src/lib/holiday/sound';
import type { HolidayStorage } from '../src/lib/holiday/progress';
import { canUseHapticFeedback, playSuccessHaptic } from '../src/lib/holiday/haptic';

function memoryStorage(initial: Record<string, string> = {}): HolidayStorage {
  const data = { ...initial };
  return {
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
  };
}

describe('holiday sound prefs', () => {
  it('по умолчанию выключает звук и музыку', () => {
    assert.equal(DEFAULT_SOUND_PREFS.sfx, false);
    assert.equal(DEFAULT_SOUND_PREFS.music, false);
    assert.deepEqual(readSoundPreference('user-1', memoryStorage()), DEFAULT_SOUND_PREFS);
  });

  it('хранит выбор по user.id и не падает на битом значении', () => {
    const storage = memoryStorage();
    assert.equal(soundStorageKey('user-1'), 'sweet-santa:holiday:sound:v1:user-1');
    assert.equal(writeSoundPreference('user-1', { sfx: true, music: false, haptic: false }, storage), true);
    assert.deepEqual(readSoundPreference('user-1', storage), { sfx: true, music: false, haptic: false });

    storage.setItem(soundStorageKey('user-1'), '{broken');
    assert.deepEqual(readSoundPreference('user-1', storage), DEFAULT_SOUND_PREFS);
  });

  it('не играет звук без явного включения и в фоне', () => {
    assert.equal(shouldPlaySfx({ sfx: false, music: false, haptic: true }, true), false);
    assert.equal(shouldPlaySfx({ sfx: true, music: false, haptic: true }, false), false);
    assert.equal(shouldPlaySfx({ sfx: true, music: false, haptic: true }, true), true);
    assert.equal(shouldPlayMusic({ sfx: true, music: false, haptic: true }, true), false);
    assert.equal(shouldPlayMusic({ sfx: false, music: true, haptic: true }, true), true);
  });

  it('для метели берет отдельный звук ветра и не подменяет им другие сцены', () => {
    assert.equal(sfxForSecretOverlay('blizzard'), 'wind');
    assert.equal(sfxForSecretOverlay('santa'), null);
    assert.equal(sfxForSecretOverlay('disco'), 'disco');
    assert.equal(sfxForSecretOverlay(undefined), null);
    assert.equal(holidaySfxSrc('wind'), '/holiday/audio/wind.wav');
    assert.equal(holidaySfxSrc('disco'), '/holiday/audio/disco.wav');
  });

  it('плавно гасит громкость эффекта к концу сцены', () => {
    assert.equal(fadeSfxVolume(0, 800), 1);
    assert.equal(fadeSfxVolume(400, 800), 0.5);
    assert.equal(fadeSfxVolume(800, 800), 0);
    assert.equal(fadeSfxVolume(1200, 800), 0);
  });

  it('пропускает вибрацию, если она выключена в настройках', () => {
    const host = {
      isVersionAtLeast: () => true,
      HapticFeedback: { notificationOccurred: () => {} },
    };
    assert.equal(canUseHapticFeedback(host), true);
    assert.equal(playSuccessHaptic(host, false), false);
    assert.equal(playSuccessHaptic(host, true), true);
  });
});
