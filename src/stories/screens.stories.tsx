import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { MiniApp } from './mini-app';

const meta = {
  title: 'Экраны/Mini App',
  component: MiniApp,
  parameters: {
    sweetSanta: {
      shell: true,
    },
  },
} satisfies Meta<typeof MiniApp>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Interactive: Story = {
  name: 'Интерактив с главной',
  parameters: {
    sweetSanta: { shell: true, scenario: 'home-list' },
  },
};

export const HomeEmpty: Story = {
  name: 'Главная пустая',
  parameters: {
    sweetSanta: { shell: true, scenario: 'empty' },
  },
};

export const HomeList: Story = {
  name: 'Главная со списком',
  parameters: {
    sweetSanta: { shell: true, scenario: 'home-list' },
  },
};

export const HomeArchive: Story = {
  name: 'Главная с архивом',
  parameters: {
    sweetSanta: { shell: true, scenario: 'home-archive' },
  },
};

export const HomeAuthError: Story = {
  name: 'Ошибка входа',
  parameters: {
    sweetSanta: { shell: true, scenario: 'auth-error' },
  },
};

export const HomeLoadError: Story = {
  name: 'Ошибка загрузки списка',
  parameters: {
    sweetSanta: { shell: true, scenario: 'games-load-error' },
  },
};

export const CreatorDraftShort: Story = {
  name: 'Лобби: мало участников',
  parameters: {
    sweetSanta: { shell: true, scenario: 'creator-draft-short' },
  },
};

export const CreatorDraftReady: Story = {
  name: 'Лобби создателя',
  parameters: {
    sweetSanta: { shell: true, scenario: 'creator-draft-ready' },
  },
};

export const CreatorLongName: Story = {
  name: 'Лобби: длинное имя',
  parameters: {
    sweetSanta: { shell: true, scenario: 'creator-long-name' },
  },
};

export const CreatorCompleted: Story = {
  name: 'Лобби после жеребьевки',
  parameters: {
    sweetSanta: { shell: true, scenario: 'creator-completed' },
  },
};

export const CreatorArchived: Story = {
  name: 'Лобби в архиве',
  parameters: {
    sweetSanta: { shell: true, scenario: 'creator-archived' },
  },
};

export const ParticipantDraft: Story = {
  name: 'Лобби участника',
  parameters: {
    sweetSanta: { shell: true, scenario: 'participant-draft' },
  },
};

export const ParticipantCompleted: Story = {
  name: 'Подарок участника',
  parameters: {
    sweetSanta: { shell: true, scenario: 'participant-completed' },
  },
};

export const GameMissing: Story = {
  name: 'Игра не найдена',
  parameters: {
    sweetSanta: { shell: true, scenario: 'game-missing' },
  },
};

export const GameLoadError: Story = {
  name: 'Сбой загрузки игры',
  parameters: {
    sweetSanta: { shell: true, scenario: 'game-load-error' },
  },
};

export const DrawError: Story = {
  name: 'Сбой жеребьевки',
  parameters: {
    sweetSanta: { shell: true, scenario: 'draw-error' },
  },
};

export const DrawImpossible: Story = {
  name: 'Невозможная раздача',
  parameters: {
    sweetSanta: { shell: true, scenario: 'draw-impossible' },
  },
};
