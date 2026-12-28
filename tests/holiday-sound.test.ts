import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
  DEFAULT_SOUND_PREFS,
  HOLIDAY_MUSIC_VOLUME,
  readSoundPreference,
  fadeSfxVolume,
  holidaySfxSrc,
  playHolidaySfx,
  stopHolidaySfxKind,
  shouldPlayMusic,
  shouldPlaySfx,
  sfxForSecretOverlay,
  soundStorageKey,
  writeSoundPreference,
} from '../src/lib/holiday/sound';
import type { HolidayStorage } from '../src/lib/holiday/progress';
import { canUseHapticFeedback, playSuccessHaptic } from '../src/lib/holiday/haptic';

function readPcmWav(filePath: string): { duration: number; samples: Float64Array } {
  const buf = readFileSync(filePath);
  const sampleRate = buf.readUInt32LE(24);
  const bits = buf.readUInt16LE(34);
  const dataSize = buf.readUInt32LE(40);
  assert.equal(bits, 16);
  const count = dataSize / 2;
  const samples = new Float64Array(count);
  for (let i = 0; i < count; i += 1) {
    samples[i] = buf.readInt16LE(44 + i * 2) / 32767;
  }
  return { duration: count / sampleRate, samples };
}

function rmsWindows(samples: Float64Array, windowCount: number): number[] {
  const win = Math.floor(samples.length / windowCount);
  const windows: number[] = [];
  for (let w = 0; w < windowCount; w += 1) {
    let sumSq = 0;
    for (let i = 0; i < win; i += 1) {
      const sample = samples[w * win + i] ?? 0;
      sumSq += sample * sample;
    }
    windows.push(Math.sqrt(sumSq / win));
  }
  return windows;
}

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
    assert.equal(sfxForSecretOverlay('santa'), 'laugh');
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

  it('держит тихий фон ниже эффектов', () => {
    assert.equal(HOLIDAY_MUSIC_VOLUME, 0.35);
  });

  it('дает смеху Санты доиграть при быстрых нажатиях и запускает снова после окончания', () => {
    const prefs = { ...DEFAULT_SOUND_PREFS, sfx: true };
    const audio = {
      paused: true,
      currentTime: 0,
      async play() { this.paused = false; },
      pause() { this.paused = true; },
    };
    const original = Object.getOwnPropertyDescriptor(globalThis, 'Audio');
    Object.defineProperty(globalThis, 'Audio', {
      configurable: true,
      value: function Audio() { return audio; },
    });
    try {
      playHolidaySfx('laugh', prefs, true);
      assert.equal(audio.paused, false);
      audio.currentTime = 0.4;
      playHolidaySfx('laugh', prefs, true);
      assert.equal(audio.currentTime, 0.4);
      audio.pause();
      playHolidaySfx('laugh', prefs, true);
      assert.equal(audio.currentTime, 0);
      assert.equal(audio.paused, false);
      stopHolidaySfxKind('laugh');
      assert.equal(audio.paused, true);
    } finally {
      if (original) Object.defineProperty(globalThis, 'Audio', original);
      else Reflect.deleteProperty(globalThis, 'Audio');
    }
  });

  it('у Санты короткая фраза с музыкальным хвостом без перегруза', () => {
    const wav = readPcmWav(`public${holidaySfxSrc('laugh')}`);
    assert.ok(wav.duration >= 2 && wav.duration <= 4);
    assert.ok(wav.samples.every((sample) => Math.abs(sample) < 0.99));
    const windows = rmsWindows(wav.samples, 8);
    assert.ok(windows[0] > 0.03 && windows[5] > 0.02);
  });

  it('зимний фон длится около 20 секунд и не держит постоянный гул', () => {
    const wav = readPcmWav('public/holiday/audio/winter.wav');
    assert.ok(wav.duration >= 16 && wav.duration <= 24);

    const windows = rmsWindows(wav.samples, 24);
    const min = Math.min(...windows);
    const max = Math.max(...windows);
    assert.ok(max > 0.04);
    // у гула окна почти одинаковые, у мелодии есть тихие и громкие куски
    assert.ok(min / max < 0.72);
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
