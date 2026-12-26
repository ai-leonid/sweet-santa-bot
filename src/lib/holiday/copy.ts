export const HOME_GAMES_TITLE = 'Мои игры';

export const DAY_GREETINGS = [
  'Пора творить новогодние чудеса!',
  'Санта уже проверяет список подарков...',
  'Ну что, сегодня побудем волшебниками?',
  'Кажется, кому-то скоро повезет!',
  'Ты сегодня хорошо себя вел?',
] as const;

export const EMPTY_GAMES_TITLE = 'Здесь появятся ваши игры';
export const CREATE_FIRST_GAME = 'Создать первую игру';
export const TITLE_PLACEHOLDER = 'Например, Операция Мандарин';
export const SUGGEST_TITLE = 'Придумать название';

export function inviteShareText(title: string): string {
  return `Пссс... У тебя секретное задание! Приглашаю тебя в Тайного Санту: ${title}. Приготовься творить новогодние чудеса!`;
}

export const SECRET_SCENE_TEXT = {
  santa: 'Хо-хо-хо! Ты меня нашел!',
  blizzard: 'Снежная буря! Загадывай желание под этим снегом.',
  sleigh: 'Сани Санты пролетели совсем рядом!',
  mandarin: 'Мандарин найден! +1 к новогоднему настроению',
  disco: 'Елка устроила новогоднюю дискотеку!',
  cookie: 'Спасибо! Теперь хватит сил еще на 347 подарков',
  title: 'Секретное название сработало!',
  'golden-flake': 'Ты поймал новогоднее чудо! Загадывай желание',
  deer: 'Олень проснулся и убежал за сугроб.',
  postcard: 'Спасибо, что создаете праздник друг для друга. Пусть в новом году у каждого найдется свой Тайный Санта!',
  calendar: 'Праздничная сцена',
} as const;

export const TITLE_SCENE_TEXT = {
  'ho-ho-ho': 'Санта машет рукой.',
  mandarin: 'Дождь из мандаринов!',
  snowman: 'Снеговик поправляет шарф.',
  'north-pole': 'Северное сияние над шапкой.',
  olivier: 'Шеф-повар Санты одобряет. Горошек на месте!',
  missing: 'Санта не найден. Возможно, застрял в дымоходе',
} as const;

export function secretSceneText(scene: {
  id: string;
  titleKey?: string | null;
  calendarKind?: string | null;
  firstName?: string | null;
}): string {
  if (scene.id === 'calendar') {
    if (scene.calendarKind === 'salute') {
      const name = scene.firstName?.trim();
      return name
        ? `С Новым годом, ${name}! Пусть в этом году чудо найдет и вас.`
        : 'С Новым годом! Пусть в этом году чудо найдет и вас.';
    }
    if (scene.calendarKind === 'christmas') {
      return 'С Рождеством! Рождественская звезда уже горит над мастерской.';
    }
    if (scene.calendarKind === 'old-new-year') {
      return 'Еще один шанс загадать желание! Старый Новый год тоже считается.';
    }
    return SECRET_SCENE_TEXT.calendar;
  }
  if (scene.id === 'title' && scene.titleKey && scene.titleKey in TITLE_SCENE_TEXT) {
    return TITLE_SCENE_TEXT[scene.titleKey as keyof typeof TITLE_SCENE_TEXT];
  }
  if (scene.id in SECRET_SCENE_TEXT) {
    return SECRET_SCENE_TEXT[scene.id as keyof typeof SECRET_SCENE_TEXT];
  }
  return 'Секрет найден';
}
