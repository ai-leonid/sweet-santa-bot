import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  addMockExclusion,
  addMockOfflineParticipant,
  createMockGame,
  getMockGameDetails,
  getMockParticipantResult,
  getMockUserGames,
  resetStoryStore,
  runMockDraw,
  setMockGameArchived,
} from '../src/stories/mocks/store';
import { CREATOR_USER, GUEST_USER } from '../src/stories/mocks/users';

describe('storybook store', () => {
  it('создает игру и сразу кладет создателя в состав', () => {
    resetStoryStore('empty');
    const created = createMockGame(CREATOR_USER, 'Проверка');
    assert.equal(created.success, true);
    assert.ok(created.game);
    const list = getMockUserGames(CREATOR_USER.id);
    assert.equal(list.success, true);
    assert.equal(list.games?.length, 1);
    assert.equal(list.games?.[0]?._count.participants, 1);
  });

  it('лобби не отдает receiverId и inviteCode участнику', () => {
    resetStoryStore('participant-draft');
    const details = getMockGameDetails(GUEST_USER.id, 'game-guest');
    assert.equal(details.success, true);
    assert.equal(details.isCreator, false);
    assert.equal(details.game?.inviteCode, null);
    assert.equal(details.game?.participants.some((item) => 'receiverId' in item), false);
  });

  it('жеребьевка пишет пары, подарок видит только свой или оффлайн создателя', () => {
    resetStoryStore('creator-draft-ready');
    const draw = runMockDraw(CREATOR_USER.id, 'game-ready');
    assert.equal(draw.success, true);

    const own = getMockGameDetails(CREATOR_USER.id, 'game-ready');
    const me = own.game?.participants.find((item) => item.userId === CREATOR_USER.id);
    assert.ok(me);
    const gift = getMockParticipantResult(CREATOR_USER.id, 'game-ready', me.id);
    assert.equal(gift.success, true);
    assert.ok(gift.receiver?.name);

    const otherOnline = own.game?.participants.find((item) => item.userId && item.userId !== CREATOR_USER.id);
    assert.ok(otherOnline);
    const hidden = getMockParticipantResult(CREATOR_USER.id, 'game-ready', otherOnline.id);
    assert.equal(hidden.success, false);

    const offline = own.game?.participants.find((item) => item.isOffline);
    assert.ok(offline);
    const offlineGift = getMockParticipantResult(CREATOR_USER.id, 'game-ready', offline.id);
    assert.equal(offlineGift.success, true);
  });

  it('создатель добавляет оффлайн и архивирует завершенную игру', () => {
    resetStoryStore('creator-draft-ready');
    const added = addMockOfflineParticipant(CREATOR_USER.id, 'game-ready', 'Оффлайн 2');
    assert.equal(added.success, true);
    const details = getMockGameDetails(CREATOR_USER.id, 'game-ready');
    assert.equal(details.game?.participants.length, 4);

    resetStoryStore('creator-completed');
    const archived = setMockGameArchived(CREATOR_USER.id, 'game-done', true);
    assert.equal(archived.success, true);
    const list = getMockUserGames(CREATOR_USER.id);
    assert.ok(list.games?.some((game) => game.id === 'game-done' && game.archivedAt));
  });

  it('стоп-лист пишется только создателем черновика', () => {
    resetStoryStore('creator-draft-ready');
    const details = getMockGameDetails(CREATOR_USER.id, 'game-ready');
    const who = details.game?.participants[0];
    const whom = details.game?.participants[1];
    assert.ok(who && whom);
    const added = addMockExclusion(CREATOR_USER.id, 'game-ready', who.id, whom.id, false);
    assert.equal(added.success, true);

    const denied = addMockExclusion(GUEST_USER.id, 'game-ready', who.id, whom.id, false);
    assert.equal(denied.success, false);
  });
});
