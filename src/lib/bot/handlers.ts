import type { Bot } from 'grammy';
import { DRAW_CONFIRM_TEXT } from '@/lib/holiday/draw-scene';
import { GIFT_OWN_CONFIRM, offlineGiftConfirmText } from '@/lib/holiday/result-gift';
import {
  addOfflineParticipantForUser,
  createGameForUser,
  getActorParticipant,
  getGameDetailsForUser,
  getUserGamesForUser,
  joinGameForUser,
  removeOfflineParticipantForUser,
  setGameArchivedForUser,
  updateGameTitleForUser,
  updateParticipantNameForUser,
} from '@/lib/game-service';
import { getParticipantResultForUser, runDrawForUser } from '@/lib/draw-service';
import {
  addExclusionForUser,
  getExclusionsForUser,
  removeExclusionForUser,
} from '@/lib/exclusion-service';
import { parseBareInviteCode, parseGameIndex, parseStartPayload } from '@/lib/bot/command-parse';
import type { BotContext } from '@/lib/bot/context';
import {
  HELP_TEXT,
  HOME_TEXT,
  STOP_MUTUAL_PROMPT,
  UNKNOWN_TEXT,
  formatGamesList,
  formatLobbyText,
  formatStopListText,
  formatStopWhoText,
} from '@/lib/bot/copy';
import { toBotError } from '@/lib/bot/errors';
import { resolveBotCurrentGame } from '@/lib/bot/game-select';
import { spoilerHtml } from '@/lib/bot/html';
import {
  emptyGamesKeyboard,
  gamePickKeyboard,
  helpKeyboard,
  hideGiftKeyboard,
  homeKeyboard,
  inviteLinksKeyboard,
  lobbyActionsKeyboard,
  navKeyboard,
  participantPickKeyboard,
  stopMenuKeyboard,
  yesNoKeyboard,
} from '@/lib/bot/keyboards';
import { parentNavScreen, type BotNavScreen } from '@/lib/bot/nav';
import { lobbyActions } from '@/lib/bot/lobby-actions';
import { availableStopTargets, canOpenStopLists } from '@/lib/bot/stop-lists';
import { participantCaption } from '@/lib/participant-display';
import {
  buildChatInviteLink,
  buildMiniAppInviteLink,
  readBotPublicNames,
} from '@/lib/bot/invite-link';

function clearPending(ctx: BotContext) {
  ctx.session.pending = undefined;
}

function setNav(ctx: BotContext, screen: BotNavScreen, whoId?: string) {
  ctx.session.navScreen = screen;
  if (whoId) ctx.session.navWhoId = whoId;
}

async function replyNav(ctx: BotContext, text: string, screen: BotNavScreen, whoId?: string) {
  setNav(ctx, screen, whoId);
  await ctx.reply(text, { reply_markup: navKeyboard() });
}

async function replyHere(ctx: BotContext, text: string) {
  await ctx.reply(text, { reply_markup: navKeyboard() });
}

async function replyNeedGame(ctx: BotContext) {
  setNav(ctx, 'home');
  await ctx.reply('Сначала выберите игру.', { reply_markup: homeKeyboard() });
}

async function replyGames(ctx: BotContext) {
  const games = await loadGames(ctx);
  if (!games) return;
  const text = formatGamesList(games.map((game) => ({
    id: game.id,
    title: game.title,
    status: game.status,
    archivedAt: game.archivedAt,
    participantCount: game._count.participants,
  })));
  setNav(ctx, 'games');
  if (games.length === 0) {
    await ctx.reply(text, { reply_markup: emptyGamesKeyboard() });
    return;
  }
  await ctx.reply(text, { reply_markup: gamePickKeyboard(games.length) });
}

async function startCreate(ctx: BotContext) {
  ctx.session.pending = { type: 'create_title' };
  await replyNav(ctx, 'Как назвать игру?', 'create');
}

async function startJoin(ctx: BotContext) {
  ctx.session.pending = { type: 'join_code' };
  await replyNav(ctx, 'Пришлите код приглашения.', 'join');
}

async function replyHome(ctx: BotContext, text: string) {
  setNav(ctx, 'home');
  await ctx.reply(text, { reply_markup: homeKeyboard() });
}

async function loadGames(ctx: BotContext) {
  const result = await getUserGamesForUser(ctx.dbUser.id);
  if (!result.success || !result.games) {
    await ctx.reply(toBotError(result.error, 'Не удалось загрузить список игр'));
    return null;
  }
  ctx.session.listedGameIds = result.games.map((game) => game.id);
  return result.games;
}

async function resolveGameId(ctx: BotContext, requestedIndex?: number): Promise<string | null> {
  const games = await loadGames(ctx);
  if (!games) return null;

  const resolved = resolveBotCurrentGame({
    games: games.map((game) => ({ id: game.id, archivedAt: game.archivedAt })),
    currentGameId: ctx.session.currentGameId,
    listedGameIds: ctx.session.listedGameIds,
    requestedIndex,
  });

  if (resolved.kind === 'empty') {
    setNav(ctx, 'games');
    await ctx.reply('Игр пока нет. Создайте игру или войдите по коду.', {
      reply_markup: emptyGamesKeyboard(),
    });
    return null;
  }
  if (resolved.kind === 'bad-index') {
    await replyNav(ctx, 'Такого номера нет. Откройте список игр.', 'games');
    return null;
  }
  if (resolved.kind === 'need-select') {
    setNav(ctx, 'games');
    await ctx.reply(
      `${formatGamesList(games.map((game) => ({
        id: game.id,
        title: game.title,
        status: game.status,
        archivedAt: game.archivedAt,
        participantCount: game._count.participants,
      })))}\n\nВыберите номер кнопкой или командой /game 1`,
      { reply_markup: gamePickKeyboard(games.length) },
    );
    return null;
  }

  ctx.session.currentGameId = resolved.gameId;
  return resolved.gameId;
}

async function loadLobby(ctx: BotContext, gameId: string) {
  const details = await getGameDetailsForUser(ctx.dbUser.id, gameId);
  if (!details.success || !details.game) {
    await ctx.reply(toBotError(details.error, 'Не удалось загрузить игру'));
    return null;
  }
  ctx.session.listedParticipantIds = details.game.participants.map((item) => item.id);
  return details;
}

async function showLobby(ctx: BotContext, gameId: string) {
  const details = await loadLobby(ctx, gameId);
  if (!details?.game) return;
  const actions = lobbyActions({
    isCreator: Boolean(details.isCreator),
    status: details.game.status,
  });
  setNav(ctx, 'lobby');
  await ctx.reply(formatLobbyText({
    title: details.game.title,
    status: details.game.status,
    isCreator: Boolean(details.isCreator),
    inviteCode: details.game.inviteCode,
    participants: details.game.participants,
  }), {
    reply_markup: lobbyActionsKeyboard(actions),
  });
}

async function sendInvite(ctx: BotContext) {
  const gameId = await resolveGameId(ctx);
  if (!gameId) return;
  const details = await loadLobby(ctx, gameId);
  if (!details?.game) return;
  if (!details.isCreator || !details.game.inviteCode) {
    await replyHere(ctx, 'Код приглашения видит только создатель до жеребьевки.');
    return;
  }
  const names = readBotPublicNames();
  const mini = buildMiniAppInviteLink({
    botName: names.botName,
    shortName: names.shortName,
    inviteCode: details.game.inviteCode,
  });
  const chat = buildChatInviteLink({
    botName: names.botName,
    inviteCode: details.game.inviteCode,
  });
  setNav(ctx, 'invite');
  await ctx.reply(
    [
      `Код: ${details.game.inviteCode}`,
      `Mini App: ${mini}`,
      `Чат: ${chat}`,
      'Чтобы бот мог писать игроку, человек должен хотя бы раз открыть личный чат.',
    ].join('\n'),
    { reply_markup: inviteLinksKeyboard(details.game.inviteCode) },
  );
}

async function startOfflineName(ctx: BotContext) {
  const gameId = await resolveGameId(ctx);
  if (!gameId) return;
  ctx.session.pending = { type: 'offline_name' };
  await replyNav(ctx, 'Имя оффлайн-игрока:', 'offline_name');
}

async function startDrawConfirm(ctx: BotContext) {
  const gameId = await resolveGameId(ctx);
  if (!gameId) return;
  ctx.session.pending = { type: 'confirm_draw' };
  setNav(ctx, 'draw_confirm');
  await ctx.reply(DRAW_CONFIRM_TEXT, { reply_markup: yesNoKeyboard('draw') });
}

async function startGiftConfirm(ctx: BotContext) {
  const gameId = await resolveGameId(ctx);
  if (!gameId) return;
  const details = await loadLobby(ctx, gameId);
  if (!details?.game) return;
  if (details.game.status !== 'COMPLETED') {
    await replyHere(ctx, 'Сначала нужно провести жеребьевку.');
    return;
  }
  ctx.session.pending = { type: 'confirm_gift' };
  setNav(ctx, 'gift_confirm');
  await ctx.reply(GIFT_OWN_CONFIRM, { reply_markup: yesNoKeyboard('gift') });
}

async function joinByCode(ctx: BotContext, inviteCode: string) {
  const result = await joinGameForUser(ctx.dbUser, inviteCode);
  if (!result.success || !result.game) {
    await ctx.reply(toBotError(result.error, 'Не удалось войти в игру'));
    return;
  }
  ctx.session.currentGameId = result.game.id;
  clearPending(ctx);
  await ctx.reply(`Вы в игре "${result.game.title}".`);
  await showLobby(ctx, result.game.id);
}

async function createWithTitle(ctx: BotContext, title: string) {
  const result = await createGameForUser(ctx.dbUser, title);
  if (!result.success || !result.game) {
    await ctx.reply(toBotError(result.error, 'Не удалось создать игру'));
    return;
  }
  ctx.session.currentGameId = result.game.id;
  clearPending(ctx);
  await ctx.reply(`Игра "${result.game.title}" создана.`);
  await showLobby(ctx, result.game.id);
}

async function startStopLists(ctx: BotContext) {
  const gameId = await resolveGameId(ctx);
  if (!gameId) return;
  const details = await loadLobby(ctx, gameId);
  if (!details?.game) return;
  if (!canOpenStopLists({
    isCreator: Boolean(details.isCreator),
    status: details.game.status,
  })) {
    await replyHere(ctx, 'Стоп-листы меняет создатель и только до жеребьевки.');
    return;
  }
  ctx.session.listedParticipantIds = details.game.participants.map((item) => item.id);
  ctx.session.pending = { type: 'stop_who' };
  setNav(ctx, 'stop_who');
  await ctx.reply(formatStopWhoText(details.game.participants), {
    reply_markup: participantPickKeyboard('stw', details.game.participants.length),
  });
}

async function showStopMenu(ctx: BotContext, whoId: string) {
  const gameId = ctx.session.currentGameId;
  if (!gameId) {
    await replyNeedGame(ctx);
    return;
  }
  const details = await loadLobby(ctx, gameId);
  if (!details?.game) return;
  if (!canOpenStopLists({
    isCreator: Boolean(details.isCreator),
    status: details.game.status,
  })) {
    clearPending(ctx);
    await replyHere(ctx, 'Стоп-листы меняет создатель и только до жеребьевки.');
    return;
  }
  const who = details.game.participants.find((item) => item.id === whoId);
  if (!who) {
    await ctx.reply('Список устарел. Откройте стоп-листы снова.');
    return;
  }
  const result = await getExclusionsForUser(ctx.dbUser.id, gameId, whoId);
  if (!result.success || !result.exclusions) {
    await ctx.reply(toBotError(result.error, 'Не удалось загрузить стоп-лист'));
    return;
  }
  ctx.session.listedExclusionIds = result.exclusions.map((item) => item.id);
  ctx.session.pending = { type: 'stop_menu', whoId };
  setNav(ctx, 'stop_menu', whoId);
  await ctx.reply(formatStopListText({
    whoName: who.name,
    items: result.exclusions.map((item) => ({ name: item.whom.name })),
  }), {
    reply_markup: stopMenuKeyboard(result.exclusions.length > 0),
  });
}

async function pickStopWho(ctx: BotContext, index: number | null) {
  const gameId = ctx.session.currentGameId;
  if (!gameId) {
    await replyNeedGame(ctx);
    return;
  }
  const details = await loadLobby(ctx, gameId);
  if (!details?.game) return;
  const participantId = index ? details.game.participants[index - 1]?.id : undefined;
  if (!participantId) {
    await ctx.reply('Пришлите номер участника из списка.');
    return;
  }
  await showStopMenu(ctx, participantId);
}

async function startStopAdd(ctx: BotContext, whoId: string) {
  const gameId = ctx.session.currentGameId;
  if (!gameId) {
    await replyNeedGame(ctx);
    return;
  }
  const details = await loadLobby(ctx, gameId);
  if (!details?.game) return;
  const who = details.game.participants.find((item) => item.id === whoId);
  if (!who) {
    await ctx.reply('Список устарел. Откройте стоп-листы снова.');
    return;
  }
  const result = await getExclusionsForUser(ctx.dbUser.id, gameId, whoId);
  if (!result.success || !result.exclusions) {
    await ctx.reply(toBotError(result.error, 'Не удалось загрузить стоп-лист'));
    return;
  }
  const targets = availableStopTargets({
    whoId,
    participants: details.game.participants,
    excludedWhomIds: result.exclusions.map((item) => item.whomId),
  });
  if (targets.length === 0) {
    await ctx.reply('Некого добавить.');
    await showStopMenu(ctx, whoId);
    return;
  }
  ctx.session.listedParticipantIds = targets.map((item) => item.id);
  ctx.session.pending = { type: 'stop_add', whoId };
  setNav(ctx, 'stop_add', whoId);
  const lines = targets.map(
    (item, index) => `${index + 1}. ${participantCaption(item.name, item.handle)}`,
  );
  await ctx.reply(`Кому ${who.name} не должен дарить?\n${lines.join('\n')}`, {
    reply_markup: participantPickKeyboard('sta', targets.length),
  });
}

async function pickStopWhom(ctx: BotContext, index: number | null) {
  const pending = ctx.session.pending;
  if (pending?.type !== 'stop_add') {
    await ctx.reply('Список устарел. Откройте стоп-листы снова.');
    return;
  }
  const gameId = ctx.session.currentGameId;
  if (!gameId) {
    await replyNeedGame(ctx);
    return;
  }
  const details = await loadLobby(ctx, gameId);
  if (!details?.game) return;
  const exclusions = await getExclusionsForUser(ctx.dbUser.id, gameId, pending.whoId);
  if (!exclusions.success || !exclusions.exclusions) {
    await ctx.reply(toBotError(exclusions.error, 'Не удалось загрузить стоп-лист'));
    return;
  }
  const targets = availableStopTargets({
    whoId: pending.whoId,
    participants: details.game.participants,
    excludedWhomIds: exclusions.exclusions.map((item) => item.whomId),
  });
  const whomId = index ? targets[index - 1]?.id : undefined;
  if (!whomId) {
    await ctx.reply('Пришлите номер участника из списка.');
    return;
  }
  ctx.session.pending = {
    type: 'confirm_stop_mutual',
    whoId: pending.whoId,
    whomId,
  };
  setNav(ctx, 'stop_mutual', pending.whoId);
  await ctx.reply(STOP_MUTUAL_PROMPT, { reply_markup: yesNoKeyboard('mutual') });
}

async function startStopRemove(ctx: BotContext, whoId: string) {
  const gameId = ctx.session.currentGameId;
  if (!gameId) {
    await replyNeedGame(ctx);
    return;
  }
  const result = await getExclusionsForUser(ctx.dbUser.id, gameId, whoId);
  if (!result.success || !result.exclusions) {
    await ctx.reply(toBotError(result.error, 'Не удалось загрузить стоп-лист'));
    return;
  }
  if (result.exclusions.length === 0) {
    await ctx.reply('Стоп-лист пуст.');
    await showStopMenu(ctx, whoId);
    return;
  }
  ctx.session.listedExclusionIds = result.exclusions.map((item) => item.id);
  ctx.session.pending = { type: 'stop_remove', whoId };
  setNav(ctx, 'stop_remove', whoId);
  const lines = result.exclusions.map(
    (item, index) => `${index + 1}. ${item.whom.name}`,
  );
  await ctx.reply(`Какой запрет снять?\n${lines.join('\n')}`, {
    reply_markup: participantPickKeyboard('str', result.exclusions.length),
  });
}

async function pickStopRemove(ctx: BotContext, index: number | null) {
  const pending = ctx.session.pending;
  if (pending?.type !== 'stop_remove') {
    await ctx.reply('Список устарел. Откройте стоп-листы снова.');
    return;
  }
  const gameId = ctx.session.currentGameId;
  if (!gameId) {
    await replyNeedGame(ctx);
    return;
  }
  const exclusions = await getExclusionsForUser(ctx.dbUser.id, gameId, pending.whoId);
  if (!exclusions.success || !exclusions.exclusions) {
    await ctx.reply(toBotError(exclusions.error, 'Не удалось загрузить стоп-лист'));
    return;
  }
  const exclusionId = index ? exclusions.exclusions[index - 1]?.id : undefined;
  if (!exclusionId) {
    await ctx.reply('Пришлите номер запрета из списка.');
    return;
  }
  const result = await removeExclusionForUser(ctx.dbUser.id, exclusionId);
  if (!result.success) {
    await ctx.reply(toBotError(result.error, 'Не удалось снять запрет'));
    await showStopMenu(ctx, pending.whoId);
    return;
  }
  await ctx.reply('Запрет снят.');
  await showStopMenu(ctx, pending.whoId);
}

async function sendGift(ctx: BotContext, participantId: string, heading: string) {
  const gameId = ctx.session.currentGameId;
  if (!gameId) {
    await replyNeedGame(ctx);
    return;
  }
  const result = await getParticipantResultForUser(ctx.dbUser.id, gameId, participantId);
  if (!result.success || !result.receiver) {
    await ctx.reply(toBotError(result.error, 'Не удалось открыть подарок'));
    return;
  }

  setNav(ctx, 'gift_shown');
  await ctx.reply(`${heading}\n${spoilerHtml(result.receiver.name)}`, {
    parse_mode: 'HTML',
    protect_content: true,
    reply_markup: hideGiftKeyboard(),
  });
}

async function handlePendingText(ctx: BotContext, text: string): Promise<boolean> {
  const pending = ctx.session.pending;
  if (!pending) return false;

  if (pending.type === 'create_title') {
    await createWithTitle(ctx, text);
    return true;
  }
  if (pending.type === 'join_code') {
    await joinByCode(ctx, text);
    return true;
  }
  if (pending.type === 'game_title') {
    const gameId = ctx.session.currentGameId;
    if (!gameId) {
      clearPending(ctx);
      await replyNeedGame(ctx);
      return true;
    }
    const result = await updateGameTitleForUser(ctx.dbUser.id, gameId, text);
    clearPending(ctx);
    if (!result.success) {
      await ctx.reply(toBotError(result.error, 'Не удалось изменить название'));
      return true;
    }
    await ctx.reply('Название обновлено.');
    return true;
  }
  if (pending.type === 'offline_name') {
    const gameId = ctx.session.currentGameId;
    if (!gameId) {
      clearPending(ctx);
      await replyNeedGame(ctx);
      return true;
    }
    const result = await addOfflineParticipantForUser(ctx.dbUser.id, gameId, text);
    clearPending(ctx);
    if (!result.success) {
      await ctx.reply(toBotError(result.error, 'Не удалось добавить участника'));
      return true;
    }
    await ctx.reply('Оффлайн-игрок добавлен.');
    await showLobby(ctx, gameId);
    return true;
  }
  if (pending.type === 'rename_pick') {
    const index = parseGameIndex(text);
    const participantId = index ? ctx.session.listedParticipantIds?.[index - 1] : undefined;
    if (!participantId) {
      await ctx.reply('Пришлите номер участника из списка.');
      return true;
    }
    ctx.session.pending = { type: 'rename_name', participantId };
    await replyNav(ctx, 'Новое имя:', 'rename_name');
    return true;
  }
  if (pending.type === 'rename_name') {
    const gameId = ctx.session.currentGameId;
    if (!gameId) {
      clearPending(ctx);
      await replyNeedGame(ctx);
      return true;
    }
    const result = await updateParticipantNameForUser(
      ctx.dbUser.id,
      gameId,
      pending.participantId,
      text,
    );
    clearPending(ctx);
    if (!result.success) {
      await ctx.reply(toBotError(result.error, 'Не удалось изменить имя'));
      return true;
    }
    await ctx.reply('Имя обновлено.');
    await showLobby(ctx, gameId);
    return true;
  }
  if (pending.type === 'kick_pick') {
    const index = parseGameIndex(text);
    const participantId = index ? ctx.session.listedParticipantIds?.[index - 1] : undefined;
    if (!participantId) {
      await ctx.reply('Пришлите номер оффлайн-игрока из списка.');
      return true;
    }
    ctx.session.pending = { type: 'confirm_kick', participantId };
    setNav(ctx, 'kick_confirm');
    await ctx.reply('Удалить этого оффлайн-игрока?', { reply_markup: yesNoKeyboard('kick') });
    return true;
  }
  if (pending.type === 'stop_who') {
    await pickStopWho(ctx, parseGameIndex(text));
    return true;
  }
  if (pending.type === 'stop_add') {
    await pickStopWhom(ctx, parseGameIndex(text));
    return true;
  }
  if (pending.type === 'stop_remove') {
    await pickStopRemove(ctx, parseGameIndex(text));
    return true;
  }
  if (pending.type === 'stop_menu' || pending.type === 'confirm_stop_mutual') {
    await ctx.reply('Выберите действие кнопкой или /cancel.');
    return true;
  }

  return false;
}

async function showRenamePick(ctx: BotContext) {
  const gameId = await resolveGameId(ctx);
  if (!gameId) return;
  const details = await loadLobby(ctx, gameId);
  if (!details?.game) return;
  if (!details.isCreator || details.game.status !== 'DRAFT') {
    await showLobby(ctx, gameId);
    return;
  }
  ctx.session.pending = { type: 'rename_pick' };
  setNav(ctx, 'rename_pick');
  const lines = details.game.participants.map(
    (item, index) => `${index + 1}. ${participantCaption(item.name, item.handle)}`,
  );
  await ctx.reply(`Кого переименовать?\n${lines.join('\n')}`, {
    reply_markup: participantPickKeyboard('ren', details.game.participants.length),
  });
}

async function showKickPick(ctx: BotContext) {
  const gameId = await resolveGameId(ctx);
  if (!gameId) return;
  const details = await loadLobby(ctx, gameId);
  if (!details?.game) return;
  const offline = details.game.participants.filter((item) => item.isOffline);
  if (!details.isCreator || details.game.status !== 'DRAFT' || offline.length === 0) {
    await showLobby(ctx, gameId);
    return;
  }
  ctx.session.listedParticipantIds = offline.map((item) => item.id);
  ctx.session.pending = { type: 'kick_pick' };
  setNav(ctx, 'kick_pick');
  const lines = offline.map((item, index) => `${index + 1}. ${item.name}`);
  await ctx.reply(`Кого удалить?\n${lines.join('\n')}`, {
    reply_markup: participantPickKeyboard('kick', offline.length),
  });
}

async function showOfflineGifts(ctx: BotContext) {
  const gameId = await resolveGameId(ctx);
  if (!gameId) return;
  const details = await loadLobby(ctx, gameId);
  if (!details?.game) return;
  const offline = details.game.participants.filter((item) => item.isOffline);
  if (!details.isCreator || details.game.status !== 'COMPLETED' || offline.length === 0) {
    await showLobby(ctx, gameId);
    return;
  }
  ctx.session.listedParticipantIds = offline.map((item) => item.id);
  setNav(ctx, 'offline_gifts');
  const lines = offline.map((item, index) => `${index + 1}. ${item.name}`);
  await ctx.reply(`Чей подарок открыть?\n${lines.join('\n')}`, {
    reply_markup: participantPickKeyboard('og', offline.length),
  });
}

async function showNavScreen(ctx: BotContext, screen: BotNavScreen) {
  if (screen === 'home') {
    await replyHome(ctx, HOME_TEXT);
    return;
  }
  if (screen === 'games') {
    await replyGames(ctx);
    return;
  }
  if (screen === 'help') {
    setNav(ctx, 'help');
    await ctx.reply(HELP_TEXT, { reply_markup: helpKeyboard() });
    return;
  }
  if (screen === 'create') {
    await startCreate(ctx);
    return;
  }
  if (screen === 'join') {
    await startJoin(ctx);
    return;
  }
  if (screen === 'lobby') {
    const gameId = ctx.session.currentGameId;
    if (!gameId) {
      await replyGames(ctx);
      return;
    }
    await showLobby(ctx, gameId);
    return;
  }
  if (screen === 'invite') {
    await sendInvite(ctx);
    return;
  }
  if (screen === 'offline_name') {
    await startOfflineName(ctx);
    return;
  }
  if (screen === 'game_title') {
    const gameId = ctx.session.currentGameId;
    if (!gameId) {
      await replyGames(ctx);
      return;
    }
    ctx.session.pending = { type: 'game_title' };
    await replyNav(ctx, 'Новое название игры:', 'game_title');
    return;
  }
  if (screen === 'rename_pick') {
    await showRenamePick(ctx);
    return;
  }
  if (screen === 'rename_name') {
    await showRenamePick(ctx);
    return;
  }
  if (screen === 'kick_pick') {
    await showKickPick(ctx);
    return;
  }
  if (screen === 'kick_confirm') {
    await showKickPick(ctx);
    return;
  }
  if (screen === 'draw_confirm') {
    await startDrawConfirm(ctx);
    return;
  }
  if (screen === 'gift_confirm' || screen === 'gift_shown') {
    await startGiftConfirm(ctx);
    return;
  }
  if (screen === 'offline_gifts' || screen === 'offline_gift_confirm') {
    await showOfflineGifts(ctx);
    return;
  }
  if (screen === 'archive_confirm') {
    const gameId = ctx.session.currentGameId;
    if (!gameId) {
      await replyGames(ctx);
      return;
    }
    await showLobby(ctx, gameId);
    return;
  }
  if (screen === 'stop_who') {
    await startStopLists(ctx);
    return;
  }

  const whoId = ctx.session.navWhoId;
  if (!whoId) {
    await startStopLists(ctx);
    return;
  }
  if (screen === 'stop_menu') {
    await showStopMenu(ctx, whoId);
    return;
  }
  if (screen === 'stop_add' || screen === 'stop_mutual') {
    await startStopAdd(ctx, whoId);
    return;
  }
  if (screen === 'stop_remove') {
    await startStopRemove(ctx, whoId);
    return;
  }

  await replyHome(ctx, HOME_TEXT);
}

export function registerBotHandlers(bot: Bot<BotContext>) {
  const pm = bot.chatType('private');

  pm.command('start', async (ctx) => {
    clearPending(ctx);
    const payload = typeof ctx.match === 'string' ? ctx.match : '';
    const start = parseStartPayload(payload);
    if (start.kind === 'invite') {
      await joinByCode(ctx, start.inviteCode);
      return;
    }
    await replyHome(ctx, HOME_TEXT);
  });

  pm.command('help', async (ctx) => {
    clearPending(ctx);
    setNav(ctx, 'help');
    await ctx.reply(HELP_TEXT, { reply_markup: helpKeyboard() });
  });

  pm.command('cancel', async (ctx) => {
    clearPending(ctx);
    await replyNav(ctx, 'Ввод отменен.', ctx.session.navScreen ?? 'home');
  });

  pm.command('games', async (ctx) => {
    clearPending(ctx);
    await replyGames(ctx);
  });

  pm.command('join', async (ctx) => {
    clearPending(ctx);
    const code = typeof ctx.match === 'string' ? ctx.match.trim() : '';
    if (!code) {
      await startJoin(ctx);
      return;
    }
    await joinByCode(ctx, code);
  });

  pm.command('game', async (ctx) => {
    clearPending(ctx);
    const raw = typeof ctx.match === 'string' ? ctx.match.trim() : '';
    const index = raw ? parseGameIndex(raw) : undefined;
    if (raw && index === null) {
      await ctx.reply('Номер игры должен быть числом, например /game 1');
      return;
    }
    const gameId = await resolveGameId(ctx, index ?? undefined);
    if (!gameId) return;
    await showLobby(ctx, gameId);
  });

  pm.command('gift', async (ctx) => {
    clearPending(ctx);
    await startGiftConfirm(ctx);
  });

  pm.command('new', async (ctx) => {
    clearPending(ctx);
    const title = typeof ctx.match === 'string' ? ctx.match.trim() : '';
    if (!title) {
      await startCreate(ctx);
      return;
    }
    await createWithTitle(ctx, title);
  });

  pm.command('invite', async (ctx) => {
    clearPending(ctx);
    await sendInvite(ctx);
  });

  pm.command('title', async (ctx) => {
    clearPending(ctx);
    const gameId = await resolveGameId(ctx);
    if (!gameId) return;
    const title = typeof ctx.match === 'string' ? ctx.match.trim() : '';
    if (!title) {
      ctx.session.pending = { type: 'game_title' };
      await replyNav(ctx, 'Новое название игры:', 'game_title');
      return;
    }
    const result = await updateGameTitleForUser(ctx.dbUser.id, gameId, title);
    if (!result.success) {
      await ctx.reply(toBotError(result.error, 'Не удалось изменить название'));
      return;
    }
    await ctx.reply('Название обновлено.');
  });

  pm.command('offline', async (ctx) => {
    clearPending(ctx);
    const name = typeof ctx.match === 'string' ? ctx.match.trim() : '';
    if (!name) {
      await startOfflineName(ctx);
      return;
    }
    const gameId = await resolveGameId(ctx);
    if (!gameId) return;
    const result = await addOfflineParticipantForUser(ctx.dbUser.id, gameId, name);
    if (!result.success) {
      await ctx.reply(toBotError(result.error, 'Не удалось добавить участника'));
      return;
    }
    await ctx.reply('Оффлайн-игрок добавлен.');
    await showLobby(ctx, gameId);
  });

  pm.command('rename', async (ctx) => {
    clearPending(ctx);
    const gameId = await resolveGameId(ctx);
    if (!gameId) return;
    const details = await loadLobby(ctx, gameId);
    if (!details?.game) return;
    if (!details.isCreator || details.game.status !== 'DRAFT') {
      await replyHere(ctx, 'Переименовать участника может создатель и только до жеребьевки.');
      return;
    }
    ctx.session.pending = { type: 'rename_pick' };
    setNav(ctx, 'rename_pick');
    const lines = details.game.participants.map(
      (item, index) => `${index + 1}. ${participantCaption(item.name, item.handle)}`,
    );
    await ctx.reply(`Кого переименовать?\n${lines.join('\n')}`, {
      reply_markup: participantPickKeyboard('ren', details.game.participants.length),
    });
  });

  pm.command('kickoffline', async (ctx) => {
    clearPending(ctx);
    const gameId = await resolveGameId(ctx);
    if (!gameId) return;
    const details = await loadLobby(ctx, gameId);
    if (!details?.game) return;
    const offline = details.game.participants.filter((item) => item.isOffline);
    if (!details.isCreator || details.game.status !== 'DRAFT') {
      await replyHere(ctx, 'Удалить оффлайн-игрока может создатель и только до жеребьевки.');
      return;
    }
    if (offline.length === 0) {
      await replyHere(ctx, 'Оффлайн-игроков нет.');
      return;
    }
    ctx.session.listedParticipantIds = offline.map((item) => item.id);
    ctx.session.pending = { type: 'kick_pick' };
    setNav(ctx, 'kick_pick');
    const lines = offline.map((item, index) => `${index + 1}. ${item.name}`);
    await ctx.reply(`Кого удалить?\n${lines.join('\n')}`, {
      reply_markup: participantPickKeyboard('kick', offline.length),
    });
  });

  pm.command('stop', async (ctx) => {
    clearPending(ctx);
    await startStopLists(ctx);
  });

  pm.command('draw', async (ctx) => {
    clearPending(ctx);
    await startDrawConfirm(ctx);
  });

  pm.command('offlinegifts', async (ctx) => {
    clearPending(ctx);
    const gameId = await resolveGameId(ctx);
    if (!gameId) return;
    const details = await loadLobby(ctx, gameId);
    if (!details?.game) return;
    if (!details.isCreator) {
      await replyHere(ctx, 'Подарки оффлайн-игроков видит только создатель.');
      return;
    }
    if (details.game.status !== 'COMPLETED') {
      await replyHere(ctx, 'Сначала нужно провести жеребьевку.');
      return;
    }
    const offline = details.game.participants.filter((item) => item.isOffline);
    if (offline.length === 0) {
      await replyHere(ctx, 'Оффлайн-игроков нет.');
      return;
    }
    ctx.session.listedParticipantIds = offline.map((item) => item.id);
    setNav(ctx, 'offline_gifts');
    const lines = offline.map((item, index) => `${index + 1}. ${item.name}`);
    await ctx.reply(`Чей подарок открыть?\n${lines.join('\n')}`, {
      reply_markup: participantPickKeyboard('og', offline.length),
    });
  });

  pm.command('archive', async (ctx) => {
    clearPending(ctx);
    const gameId = await resolveGameId(ctx);
    if (!gameId) return;
    ctx.session.pending = { type: 'confirm_archive', archived: true };
    setNav(ctx, 'archive_confirm');
    await ctx.reply('Отправить игру в архив?', { reply_markup: yesNoKeyboard('archive') });
  });

  pm.command('unarchive', async (ctx) => {
    clearPending(ctx);
    const gameId = await resolveGameId(ctx);
    if (!gameId) return;
    ctx.session.pending = { type: 'confirm_archive', archived: false };
    setNav(ctx, 'archive_confirm');
    await ctx.reply('Вернуть игру из архива?', { reply_markup: yesNoKeyboard('unarchive') });
  });

  pm.callbackQuery(/^nav:(back|home)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const action = ctx.match[1];
    if (action === 'home') {
      clearPending(ctx);
      await replyHome(ctx, HOME_TEXT);
      return;
    }

    const current = ctx.session.navScreen ?? 'home';
    const parent = parentNavScreen(current);
    clearPending(ctx);
    await showNavScreen(ctx, parent);
  });

  pm.callbackQuery(/^home:(new|join|games)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    clearPending(ctx);
    const action = ctx.match[1];
    if (action === 'new') {
      await startCreate(ctx);
      return;
    }
    if (action === 'join') {
      await startJoin(ctx);
      return;
    }
    await replyGames(ctx);
  });

  pm.callbackQuery(/^act:(invite|offline|stop|draw|gift)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    clearPending(ctx);
    const action = ctx.match[1];
    if (action === 'invite') {
      await sendInvite(ctx);
      return;
    }
    if (action === 'offline') {
      await startOfflineName(ctx);
      return;
    }
    if (action === 'stop') {
      await startStopLists(ctx);
      return;
    }
    if (action === 'draw') {
      await startDrawConfirm(ctx);
      return;
    }
    await startGiftConfirm(ctx);
  });

  pm.callbackQuery(/^pickg:(\d+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const index = parseGameIndex(ctx.match[1] ?? '');
    if (!index) return;
    const gameId = await resolveGameId(ctx, index);
    if (!gameId) return;
    await showLobby(ctx, gameId);
  });

  pm.callbackQuery(/^ren:(\d+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const index = parseGameIndex(ctx.match[1] ?? '');
    const participantId = index ? ctx.session.listedParticipantIds?.[index - 1] : undefined;
    if (!participantId) {
      await ctx.reply('Список устарел. Повторите /rename');
      return;
    }
    ctx.session.pending = { type: 'rename_name', participantId };
    await replyNav(ctx, 'Новое имя:', 'rename_name');
  });

  pm.callbackQuery(/^kick:(\d+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const index = parseGameIndex(ctx.match[1] ?? '');
    const participantId = index ? ctx.session.listedParticipantIds?.[index - 1] : undefined;
    if (!participantId) {
      await ctx.reply('Список устарел. Повторите /kickoffline');
      return;
    }
    ctx.session.pending = { type: 'confirm_kick', participantId };
    setNav(ctx, 'kick_confirm');
    await ctx.reply('Удалить этого оффлайн-игрока?', { reply_markup: yesNoKeyboard('kick') });
  });

  pm.callbackQuery(/^stw:(\d+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    await pickStopWho(ctx, parseGameIndex(ctx.match[1] ?? ''));
  });

  pm.callbackQuery(/^sta:(\d+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    await pickStopWhom(ctx, parseGameIndex(ctx.match[1] ?? ''));
  });

  pm.callbackQuery(/^str:(\d+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    await pickStopRemove(ctx, parseGameIndex(ctx.match[1] ?? ''));
  });

  pm.callbackQuery(/^stm:(add|del|who|lobby)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const action = ctx.match[1];
    if (action === 'who') {
      await startStopLists(ctx);
      return;
    }
    if (action === 'lobby') {
      const gameId = ctx.session.currentGameId;
      clearPending(ctx);
      if (!gameId) {
        await replyNeedGame(ctx);
        return;
      }
      await showLobby(ctx, gameId);
      return;
    }
    const pending = ctx.session.pending;
    const whoId = pending && 'whoId' in pending ? pending.whoId : undefined;
    if (!whoId) {
      await ctx.reply('Список устарел. Откройте стоп-листы снова.');
      return;
    }
    if (action === 'add') {
      await startStopAdd(ctx, whoId);
      return;
    }
    await startStopRemove(ctx, whoId);
  });

  pm.callbackQuery(/^og:(\d+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const index = parseGameIndex(ctx.match[1] ?? '');
    const participantId = index ? ctx.session.listedParticipantIds?.[index - 1] : undefined;
    const gameId = ctx.session.currentGameId;
    if (!participantId || !gameId) {
      await ctx.reply('Список устарел. Повторите /offlinegifts');
      return;
    }
    const details = await loadLobby(ctx, gameId);
    const participant = details?.game?.participants.find((item) => item.id === participantId);
    ctx.session.pending = { type: 'confirm_offline_gift', participantId };
    setNav(ctx, 'offline_gift_confirm');
    const name = participant?.name ?? 'участника';
    await ctx.reply(offlineGiftConfirmText(name), {
      reply_markup: yesNoKeyboard('ogift'),
    });
  });

  pm.callbackQuery('hidegift', async (ctx) => {
    await ctx.answerCallbackQuery();
    try {
      await ctx.deleteMessage();
    } catch {
      await ctx.reply('Сообщение уже нельзя удалить. Скройте его у себя в чате.');
    }
  });

  pm.callbackQuery(/^cfm:([a-z]+):([01])$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const action = ctx.match[1];
    const accepted = ctx.match[2] === '1';
    const pending = ctx.session.pending;
    clearPending(ctx);

    if (action === 'mutual') {
      if (pending?.type !== 'confirm_stop_mutual') {
        await ctx.reply('Подтверждение устарело. Откройте стоп-листы снова.');
        return;
      }
      const gameId = ctx.session.currentGameId;
      if (!gameId) {
        await replyNeedGame(ctx);
        return;
      }
      const result = await addExclusionForUser(
        ctx.dbUser.id,
        gameId,
        pending.whoId,
        pending.whomId,
        accepted,
      );
      if (!result.success) {
        await ctx.reply(toBotError(result.error, 'Не удалось добавить запрет'));
        await showStopMenu(ctx, pending.whoId);
        return;
      }
      await ctx.reply(accepted ? 'Запрет добавлен взаимно.' : 'Запрет добавлен.');
      await showStopMenu(ctx, pending.whoId);
      return;
    }

    if (!accepted) {
      const gameId = ctx.session.currentGameId;
      if (gameId) {
        await showLobby(ctx, gameId);
        return;
      }
      await replyHome(ctx, HOME_TEXT);
      return;
    }

    if (action === 'gift') {
      if (pending?.type !== 'confirm_gift') {
        await ctx.reply('Подтверждение устарело. Повторите /gift');
        return;
      }
      const gameId = ctx.session.currentGameId;
      if (!gameId) {
        await replyNeedGame(ctx);
        return;
      }
      const participant = await getActorParticipant(ctx.dbUser.id, gameId);
      if (!participant) {
        await ctx.reply('Вы не участник этой игры');
        return;
      }
      await sendGift(ctx, participant.id, 'Ваш подопечный:');
      return;
    }

    if (action === 'ogift') {
      if (pending?.type !== 'confirm_offline_gift') {
        await ctx.reply('Подтверждение устарело. Повторите /offlinegifts');
        return;
      }
      await sendGift(ctx, pending.participantId, 'Подарок оффлайн-игрока:');
      return;
    }

    if (action === 'draw') {
      if (pending?.type !== 'confirm_draw') {
        await ctx.reply('Подтверждение устарело. Повторите /draw');
        return;
      }
      const gameId = ctx.session.currentGameId;
      if (!gameId) {
        await replyNeedGame(ctx);
        return;
      }
      const result = await runDrawForUser(ctx.dbUser.id, gameId);
      if (!result.success) {
        await ctx.reply(toBotError(result.error, 'Не удалось провести жеребьевку'));
        return;
      }
      await ctx.reply('Жеребьевка прошла. Свой подарок можно открыть кнопкой ниже или командой /gift.');
      await showLobby(ctx, gameId);
      return;
    }

    if (action === 'kick') {
      if (pending?.type !== 'confirm_kick') {
        await ctx.reply('Подтверждение устарело. Повторите /kickoffline');
        return;
      }
      const gameId = ctx.session.currentGameId;
      if (!gameId) {
        await replyNeedGame(ctx);
        return;
      }
      const result = await removeOfflineParticipantForUser(
        ctx.dbUser.id,
        gameId,
        pending.participantId,
      );
      if (!result.success) {
        await ctx.reply(toBotError(result.error, 'Не удалось удалить участника'));
        return;
      }
      await ctx.reply('Оффлайн-игрок удален.');
      await showLobby(ctx, gameId);
      return;
    }

    if (action === 'archive' || action === 'unarchive') {
      if (pending?.type !== 'confirm_archive') {
        await ctx.reply('Подтверждение устарело. Повторите команду архива');
        return;
      }
      const gameId = ctx.session.currentGameId;
      if (!gameId) {
        await replyNeedGame(ctx);
        return;
      }
      const archived = action === 'archive';
      const result = await setGameArchivedForUser(ctx.dbUser.id, gameId, archived);
      if (!result.success) {
        await ctx.reply(toBotError(result.error, 'Не удалось обновить архив'));
        return;
      }
      await ctx.reply(archived ? 'Игра в архиве.' : 'Игра снова в основном списке.');
    }
  });

  pm.on('message:text', async (ctx) => {
    const text = ctx.message.text.trim();
    if (text.startsWith('/')) {
      await replyHere(ctx, 'Неизвестная команда. Список: /help');
      return;
    }
    const handled = await handlePendingText(ctx, text);
    if (handled) return;

    const inviteCode = parseBareInviteCode(text);
    if (inviteCode) {
      await joinByCode(ctx, inviteCode);
      return;
    }

    await replyHome(ctx, UNKNOWN_TEXT);
  });
}
