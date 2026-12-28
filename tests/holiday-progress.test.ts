import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  collectMandarin,
  emptyProgress,
  localDateKey,
  progressStorageKey,
  readProgress,
  recordFind,
  writeProgress,
  markCelebration,
  mergeHolidayProgress,
  type HolidayStorage,
  type SecretId,
} from '../src/lib/holiday/progress';

function memoryStorage(initial: Record<string, string> = {}): HolidayStorage & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
  };
}

describe('holiday progress storage', () => {
  it('строит ключ по user.id без initData и имени', () => {
    assert.equal(progressStorageKey('user-1'), 'sweet-santa:holiday:v1:user-1');
  });

  it('пишет дату события в формате YYYY-MM-DD по местному времени', () => {
    assert.equal(localDateKey(new Date(2026, 11, 26, 23, 59)), '2026-12-26');
    assert.equal(localDateKey(new Date(2027, 0, 1, 0, 0)), '2027-01-01');
  });

  it('сохраняет первую находку и не создает вторую запись', () => {
    const first = recordFind(emptyProgress(), 'santa');
    assert.equal(first.isNew, true);
    assert.deepEqual(first.progress.found, ['santa']);

    const again = recordFind(first.progress, 'santa');
    assert.equal(again.isNew, false);
    assert.deepEqual(again.progress.found, ['santa']);
  });

  it('считает мандарины до 10 и не поднимает счетчик выше', () => {
    let progress = emptyProgress();
    for (let index = 0; index < 9; index += 1) {
      progress = collectMandarin(progress, `m-${index}`, null).progress;
    }
    assert.equal(progress.mandarins, 9);

    progress = collectMandarin(progress, 'm-9', null).progress;
    assert.equal(progress.mandarins, 10);

    progress = collectMandarin(progress, 'm-10', null).progress;
    assert.equal(progress.mandarins, 10);
    assert.deepEqual(progress.found, ['mandarin']);
  });

  it('повторный сбор того же появления не увеличивает счетчик', () => {
    const first = collectMandarin(emptyProgress(), 'spawn-1', null);
    assert.equal(first.collected, true);
    assert.equal(first.progress.mandarins, 1);

    const again = collectMandarin(first.progress, 'spawn-1', 'spawn-1');
    assert.equal(again.collected, false);
    assert.equal(again.progress.mandarins, 1);
  });

  it('отбрасывает поврежденное значение и неизвестную версию', () => {
    const storage = memoryStorage({
      [progressStorageKey('user-1')]: '{broken',
    });
    assert.deepEqual(readProgress('user-1', storage), emptyProgress());

    storage.setItem(progressStorageKey('user-1'), JSON.stringify({ version: 2, found: ['santa'] }));
    assert.deepEqual(readProgress('user-1', storage), emptyProgress());

    storage.setItem(
      progressStorageKey('user-1'),
      JSON.stringify({
        version: 1,
        found: ['santa', 'santa', 'hack', 12],
        mandarins: 99,
        lastCelebrationDate: '26.12.2026',
        lastRareDates: { sleigh: '2026-12-26', cookie: 'nope' },
      }),
    );
    assert.deepEqual(readProgress('user-1', storage), {
      version: 1,
      found: ['santa'],
      mandarins: 10,
      lastCelebrationDate: null,
      lastRareDates: { sleigh: '2026-12-26' },
    });
  });

  it('не падает, если запись запрещена, и продолжает в памяти', () => {
    const broken: HolidayStorage = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
    };

    assert.deepEqual(readProgress('user-1', broken), emptyProgress());
    assert.equal(writeProgress('user-1', emptyProgress(), broken), false);
    assert.deepEqual(readProgress('user-1', null), emptyProgress());
  });

  it('не читает прогресс другого пользователя', () => {
    const storage = memoryStorage();
    const saved = recordFind(emptyProgress(), 'postcard').progress;
    assert.equal(writeProgress('user-1', saved, storage), true);
    assert.deepEqual(readProgress('user-2', storage), emptyProgress());
    assert.deepEqual(readProgress('user-1', storage).found, ['postcard']);
  });

  it('отмечает календарный финал датой YYYY-MM-DD', () => {
    const marked = markCelebration(emptyProgress(), '2027-01-01');
    assert.equal(marked.lastCelebrationDate, '2027-01-01');
    assert.equal(markCelebration(marked, 'bad').lastCelebrationDate, '2027-01-01');
  });
});

describe('holiday progress merge', () => {
  it('объединяет найденные ID как множество и берет максимум мандаринов', () => {
    const local = {
      ...emptyProgress(),
      found: ['santa', 'cookie'] as SecretId[],
      mandarins: 4,
      lastCelebrationDate: '2027-01-01',
    };
    const remote = {
      ...emptyProgress(),
      found: ['cookie', 'deer'] as SecretId[],
      mandarins: 7,
      lastCelebrationDate: null,
    };

    const merged = mergeHolidayProgress(local, remote);
    assert.deepEqual(merged.found, ['santa', 'cookie', 'deer']);
    assert.equal(merged.mandarins, 7);
    assert.equal(merged.lastCelebrationDate, '2027-01-01');
  });

  it('повторная отправка того же прогресса не суммирует мандарины', () => {
    const once = { ...emptyProgress(), found: ['mandarin'] as SecretId[], mandarins: 3 };
    const merged = mergeHolidayProgress(once, once);
    assert.equal(merged.mandarins, 3);
    assert.deepEqual(merged.found, ['mandarin']);
  });
});

