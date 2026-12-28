import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  formatJoinedAt,
  participantCaption,
  participantHandle,
  resolveParticipantDisplayName,
  sanitizePersonName,
  telegramFullName,
} from '../src/lib/participant-display';

describe('sanitizePersonName', () => {
  it('обрезает края и схлопывает пробелы', () => {
    assert.equal(sanitizePersonName('  Денис   Иванов  '), 'Денис Иванов');
  });

  it('убирает невидимые и управляющие символы', () => {
    assert.equal(sanitizePersonName('Де\u200Bнис\u0007'), 'Денис');
  });

  it('оставляет эмодзи и не-ASCII буквы', () => {
    assert.equal(sanitizePersonName('Анна 🎄'), 'Анна 🎄');
  });
});

describe('telegramFullName', () => {
  it('склеивает имя и фамилию', () => {
    assert.equal(telegramFullName('Денис', 'Иванов'), 'Денис Иванов');
  });

  it('оставляет только имя, если фамилии нет', () => {
    assert.equal(telegramFullName('Денис', null), 'Денис');
  });
});

describe('resolveParticipantDisplayName', () => {
  it('для онлайн без ручной правки показывает полное имя из Telegram', () => {
    assert.equal(
      resolveParticipantDisplayName({
        storedName: 'Денис',
        firstName: 'Денис',
        lastName: 'Иванов',
        username: 'denis',
        telegramId: '111',
        isOffline: false,
        participantId: 'part-1',
      }),
      'Денис Иванов',
    );
  });

  it('сохраняет имя, которое создатель задал вручную', () => {
    assert.equal(
      resolveParticipantDisplayName({
        storedName: 'Денис с работы',
        firstName: 'Денис',
        lastName: 'Иванов',
        username: 'denis',
        telegramId: '111',
        isOffline: false,
        participantId: 'part-1',
      }),
      'Денис с работы',
    );
  });

  it('если имя после очистки пустое, берет username', () => {
    assert.equal(
      resolveParticipantDisplayName({
        storedName: '\u200B',
        firstName: '\u200B',
        lastName: null,
        username: 'ghost',
        telegramId: '222',
        isOffline: false,
        participantId: 'part-2',
      }),
      '@ghost',
    );
  });

  it('если нет ни имени, ни username, берет id', () => {
    assert.equal(
      resolveParticipantDisplayName({
        storedName: '',
        firstName: '',
        lastName: null,
        username: null,
        telegramId: '333',
        isOffline: false,
        participantId: 'part-3',
      }),
      'id 333',
    );
  });

  it('для оффлайн оставляет игровое имя', () => {
    assert.equal(
      resolveParticipantDisplayName({
        storedName: 'Бабушка',
        firstName: null,
        lastName: null,
        username: null,
        telegramId: null,
        isOffline: true,
        participantId: 'offline-abcdef12',
      }),
      'Бабушка',
    );
  });

  it('для оффлайн без имени не подставляет id', () => {
    assert.equal(
      resolveParticipantDisplayName({
        storedName: '',
        firstName: null,
        lastName: null,
        username: null,
        telegramId: null,
        isOffline: true,
        participantId: 'offline-abcdef12',
      }),
      'Оффлайн',
    );
  });
});

describe('participantHandle', () => {
  it('показывает @username', () => {
    assert.equal(
      participantHandle({
        username: 'denis',
        telegramId: '111',
        participantId: 'part-1',
        isOffline: false,
      }),
      '@denis',
    );
  });

  it('без username показывает telegram id', () => {
    assert.equal(
      participantHandle({
        username: null,
        telegramId: '111',
        participantId: 'part-1',
        isOffline: false,
      }),
      'id 111',
    );
  });

  it('для оффлайн не показывает идентификатор', () => {
    assert.equal(
      participantHandle({
        username: null,
        telegramId: null,
        participantId: 'offline-abcdef12',
        isOffline: true,
      }),
      '',
    );
  });
});

describe('participantCaption', () => {
  it('склеивает имя и handle для елки и стоп-листа', () => {
    assert.equal(participantCaption('Денис Иванов', '@denis'), 'Денис Иванов · @denis');
  });

  it('без handle оставляет только имя', () => {
    assert.equal(participantCaption('Передача', ''), 'Передача');
  });
});

describe('formatJoinedAt', () => {
  it('пишет дату и время входа как день.месяц часы:минуты', () => {
    const joinedAt = new Date(2026, 11, 27, 4, 24);
    assert.equal(formatJoinedAt(joinedAt), '27.12 04:24');
  });
});
