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
