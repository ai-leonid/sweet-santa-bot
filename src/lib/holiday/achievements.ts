import { SECRET_IDS, type HolidayProgress, type SecretId } from './progress';

export const SECRET_CATALOG: Record<SecretId, string> = {
  santa: 'Секретный Санта',
  blizzard: 'Снежная буря',
  sleigh: 'Пролетающие сани',
  mandarin: 'Спрятанный мандарин',
  disco: 'Дискотека на елке',
  cookie: 'Покормить Санту',
  title: 'Секретное название',
  'golden-flake': 'Золотая снежинка',
  deer: 'Спящий олень',
  postcard: 'Открытка от разработчика',
};

export const SECRET_HINTS: Record<SecretId, string> = {
  santa: 'Постучи несколько раз по Санте в шапке',
  blizzard: 'Нажми на снежинку рядом с заголовком',
  sleigh: 'Иногда над главной пролетают сани - успей нажать',
  mandarin: 'Подожди на главной или в лобби: мандарин сам появится',
  disco: 'В лобби с тремя участниками нажми на звезду елки',
  cookie: 'В лобби под елкой иногда лежит печенье',
  title: 'Создай игру с особым новогодним названием',
  'golden-flake': 'Иногда в шапке вспыхивает золотая снежинка',
  deer: 'Подожди на главной и ничего не нажимай',
  postcard: 'Несколько раз нажми на подпись Sweet Santa внизу главной',
};

export const SECRET_REVEALS: Record<SecretId, string> = {
  santa: 'Секрет открылся после пяти касаний портрета Санты в шапке.',
  blizzard: 'Снежинка у заголовка запустила метель после трех нажатий.',
  sleigh: 'Ты успел нажать на сани, пока они стояли у края шапки.',
  mandarin: 'Мандарин появился сам после короткого просмотра главной или лобби.',
  disco: 'Семь нажатий на звезду елки в лобби устроили дискотеку.',
  cookie: 'Печенье нашлось под елкой в лобби, и ты угостил Санту.',
  title: 'Секрет сработал из-за особого названия созданной игры.',
  'golden-flake': 'Ты поймал золотую снежинку, пока она светилась в шапке.',
  deer: 'Спящий олень появился на главной после паузы без касаний.',
  postcard: 'Открытка открылась после семи нажатий на подпись Sweet Santa.',
};

export const ACHIEVEMENTS = [
  { id: 'deer-hunter', title: 'Охотник за оленями', hint: 'Поймай пролетающие сани' },
  { id: 'mandarin-magnate', title: 'Мандариновый магнат', hint: 'Собери 10 мандаринов' },
  { id: 'blizzard-lord', title: 'Повелитель метели', hint: 'Вызови снежную бурю' },
  { id: 'santa-friend', title: 'Знакомый Санты', hint: 'Найди секретного Санту' },
  { id: 'kind-elf', title: 'Заботливый эльф', hint: 'Угости Санту печеньем' },
  { id: 'lucky', title: 'Счастливчик', hint: 'Поймай золотую снежинку' },
  { id: 'chief-wizard', title: 'Главный волшебник', hint: 'Найди все 10 секретов' },
] as const;

export type AchievementId = (typeof ACHIEVEMENTS)[number]['id'];

export function canOpenSecretsGallery(progress: HolidayProgress): boolean {
  return progress.found.length > 0;
}

export function foundSecretCount(progress: HolidayProgress): number {
  return SECRET_IDS.filter((id) => progress.found.includes(id)).length;
}

export function listSecretCards(progress: HolidayProgress): Array<{
  id: SecretId;
  title: string;
  found: boolean;
  reveal: string | null;
}> {
  return SECRET_IDS.map((id) => {
    const found = progress.found.includes(id);
    return {
      id,
      found,
      title: found ? SECRET_CATALOG[id] : SECRET_HINTS[id],
      reveal: found ? SECRET_REVEALS[id] : null,
    };
  });
}

function isUnlocked(id: AchievementId, progress: HolidayProgress): boolean {
  if (id === 'deer-hunter') return progress.found.includes('sleigh');
  if (id === 'mandarin-magnate') return progress.mandarins >= 10;
  if (id === 'blizzard-lord') return progress.found.includes('blizzard');
  if (id === 'santa-friend') return progress.found.includes('santa');
  if (id === 'kind-elf') return progress.found.includes('cookie');
  if (id === 'lucky') return progress.found.includes('golden-flake');
  return foundSecretCount(progress) >= 10;
}

export function listAchievementStates(progress: HolidayProgress): Array<{
  id: AchievementId;
  title: string;
  hint: string;
  unlocked: boolean;
}> {
  return ACHIEVEMENTS.map((item) => ({
    id: item.id,
    title: item.title,
    hint: item.hint,
    unlocked: isUnlocked(item.id, progress),
  }));
}
