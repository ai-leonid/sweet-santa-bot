import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DRAW_CONFIRM_TEXT,
  DRAW_REFRESH_AFTER_SUCCESS,
  DRAW_UNKNOWN_ERROR,
  DRAW_ASSIGNMENT_ERROR,
  createDrawSceneState,
  isAssignmentDrawError,
  pendingCaption,
  reduceDrawScene,
  shouldShowDrawFinale,
} from '../src/lib/holiday/draw-scene';

describe('reduceDrawScene', () => {
  it('отмена подтверждения оставляет idle без вызова жеребьевки', () => {
    const start = createDrawSceneState();
    const next = reduceDrawScene(start, { type: 'cancel' });
    assert.equal(next.state.phase, 'idle');
    assert.equal(next.effect, 'none');
    assert.equal(next.state.runDrawCalls, 0);
  });

  it('подтверждение из idle переводит в pending и вызывает жеребьевку один раз', () => {
    const next = reduceDrawScene(createDrawSceneState(), { type: 'confirm' });
    assert.equal(next.state.phase, 'pending');
    assert.equal(next.effect, 'run-draw');
    assert.equal(next.state.runDrawCalls, 1);
    assert.equal(next.state.lockActions, true);
  });

  it('повторное подтверждение во время pending не добавляет вызов', () => {
    const pending = reduceDrawScene(createDrawSceneState(), { type: 'confirm' }).state;
    const next = reduceDrawScene(pending, { type: 'confirm' });
    assert.equal(next.state.phase, 'pending');
    assert.equal(next.effect, 'none');
    assert.equal(next.state.runDrawCalls, 1);
  });

  it('успех сразу просит перечитать лобби и показывает финал этого запуска', () => {
    const pending = reduceDrawScene(createDrawSceneState(), { type: 'confirm' }).state;
    const next = reduceDrawScene(pending, { type: 'success' });
    assert.equal(next.state.phase, 'success');
    assert.equal(next.effect, 'reload-lobby');
    assert.equal(next.state.showFinale, true);
    assert.equal(shouldShowDrawFinale(next.state), true);
  });

  it('отказ сервера останавливает сцену без конфетти и сверяет статус', () => {
    const pending = reduceDrawScene(createDrawSceneState(), { type: 'confirm' }).state;
    const next = reduceDrawScene(pending, { type: 'failure', assignmentImpossible: true });
    assert.equal(next.state.phase, 'error');
    assert.equal(next.effect, 'reload-lobby');
    assert.equal(next.state.showFinale, false);
    assert.equal(next.state.message, DRAW_ASSIGNMENT_ERROR);
  });

  it('неизвестная ошибка просит обновить игру', () => {
    const pending = reduceDrawScene(createDrawSceneState(), { type: 'confirm' }).state;
    const next = reduceDrawScene(pending, { type: 'failure', assignmentImpossible: false });
    assert.equal(next.state.message, DRAW_UNKNOWN_ERROR);
    assert.equal(next.state.showFinale, false);
  });

  it('сетевой сбой переводит в checking и только читает лобби', () => {
    const pending = reduceDrawScene(createDrawSceneState(), { type: 'confirm' }).state;
    const next = reduceDrawScene(pending, { type: 'transport-error' });
    assert.equal(next.state.phase, 'checking');
    assert.equal(next.effect, 'reload-lobby');
    assert.equal(next.state.runDrawCalls, 1);
  });

  it('ошибка чтения после успеха или checking оставляет только обновление', () => {
    const pending = reduceDrawScene(createDrawSceneState(), { type: 'confirm' }).state;
    const success = reduceDrawScene(pending, { type: 'success' }).state;
    const afterSuccess = reduceDrawScene(success, { type: 'reload-error' });
    assert.equal(afterSuccess.state.phase, 'refresh-only');
    assert.equal(afterSuccess.state.message, DRAW_REFRESH_AFTER_SUCCESS);
    assert.equal(afterSuccess.effect, 'none');

    const checking = reduceDrawScene(pending, { type: 'transport-error' }).state;
    const afterChecking = reduceDrawScene(checking, { type: 'reload-error' });
    assert.equal(afterChecking.state.phase, 'refresh-only');
  });

  it('refresh-only после COMPLETED не повторяет финал', () => {
    const pending = reduceDrawScene(createDrawSceneState(), { type: 'confirm' }).state;
    const success = reduceDrawScene(pending, { type: 'success' }).state;
    const refreshOnly = reduceDrawScene(success, { type: 'reload-error' }).state;
    const next = reduceDrawScene(refreshOnly, { type: 'reload-ok', status: 'COMPLETED' });
    assert.equal(next.state.phase, 'idle');
    assert.equal(next.state.showFinale, false);
    assert.equal(shouldShowDrawFinale(next.state), false);
  });

  it('checking плюс DRAFT возвращает idle и требует новое подтверждение', () => {
    const pending = reduceDrawScene(createDrawSceneState(), { type: 'confirm' }).state;
    const checking = reduceDrawScene(pending, { type: 'transport-error' }).state;
    const next = reduceDrawScene(checking, { type: 'reload-ok', status: 'DRAFT' });
    assert.equal(next.state.phase, 'idle');
    assert.equal(next.state.lockActions, false);
    const retry = reduceDrawScene(next.state, { type: 'confirm' });
    assert.equal(retry.effect, 'run-draw');
    assert.equal(retry.state.runDrawCalls, 2);
  });

  it('после ошибки и сверки DRAFT снова можно подтвердить жеребьевку', () => {
    const pending = reduceDrawScene(createDrawSceneState(), { type: 'confirm' }).state;
    const failed = reduceDrawScene(pending, { type: 'failure', assignmentImpossible: true }).state;
    const idle = reduceDrawScene(failed, { type: 'reload-ok', status: 'DRAFT' }).state;
    assert.equal(idle.phase, 'idle');
    assert.equal(idle.lockActions, false);
    assert.equal(idle.message, DRAW_ASSIGNMENT_ERROR);
  });

  it('после сверки COMPLETED запрещает повторный запуск и не гасит финал этого запуска', () => {
    const pending = reduceDrawScene(createDrawSceneState(), { type: 'confirm' }).state;
    const success = reduceDrawScene(pending, { type: 'success' }).state;
    const next = reduceDrawScene(success, { type: 'reload-ok', status: 'COMPLETED' });
    assert.equal(next.state.lockActions, true);
    assert.equal(next.state.phase, 'success');
    assert.equal(next.state.showFinale, true);
    const retry = reduceDrawScene(next.state, { type: 'confirm' });
    assert.equal(retry.effect, 'none');
  });
});

describe('pendingCaption', () => {
  it('первые полторы секунды держит стартовую подпись', () => {
    assert.equal(pendingCaption(0), 'Письма летят в мешок...');
    assert.equal(pendingCaption(1499), 'Письма летят в мешок...');
  });

  it('после 1.5 секунды меняет подписи ожидания', () => {
    assert.equal(pendingCaption(1500), 'Пересчитываем мандарины...');
    assert.equal(pendingCaption(3000), 'Олени перемешивают письма...');
    assert.equal(pendingCaption(4500), 'Санта распределяет подарки...');
    assert.equal(pendingCaption(6000), 'Последние приготовления...');
  });

  it('при долгом ответе оставляет спокойное ожидание сервера', () => {
    assert.equal(pendingCaption(8000), 'Ждем ответ сервера');
  });
});

describe('draw helpers', () => {
  it('узнает отказ из-за стоп-листов по тексту сервера', () => {
    assert.equal(
      isAssignmentDrawError('Could not find a valid assignment matching all exclusions. Try removing some restrictions.'),
      true,
    );
    assert.equal(isAssignmentDrawError('Failed to run draw'), false);
  });

  it('держит явное предупреждение перед запуском', () => {
    assert.equal(DRAW_CONFIRM_TEXT, 'Жеребьевку нельзя отменить. Начать?');
  });
});
