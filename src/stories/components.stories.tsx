import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { GameGiftCard } from '@/components/game/game-gift-card';
import { LobbyTree } from '@/components/game/lobby-tree';
import { ResultGift } from '@/components/game/result-gift';
import { ResultsView } from '@/components/game/results-view';
import { AddOfflineParticipantDialog } from '@/components/game/add-offline-participant-dialog';
import { EditOfflineParticipantDialog } from '@/components/game/edit-offline-participant-dialog';
import { ExclusionModal } from '@/components/game/exclusion-modal';
import { RenameGameDialog } from '@/components/game/rename-game-dialog';
import { AppSettings } from '@/components/holiday/app-settings';
import { getMockGameDetails } from './mocks/store';
import { CREATOR_USER } from './mocks/users';

function readyParticipants() {
  return getMockGameDetails(CREATOR_USER.id, 'game-ready').game?.participants ?? [];
}

function doneParticipants() {
  return getMockGameDetails(CREATOR_USER.id, 'game-done').game?.participants ?? [];
}

const meta = {
  title: 'Компоненты/Игра',
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const GiftCardDraft: Story = {
  name: 'Карточка игры: черновик',
  render: () => (
    <div className="mx-auto max-w-md p-4">
      <GameGiftCard gameId="game-ready" title="Офисный обмен" status="DRAFT" participantsCount={3} />
    </div>
  ),
};

export const GiftCardDone: Story = {
  name: 'Карточка игры: жеребьевка прошла',
  parameters: { sweetSanta: { scenario: 'creator-completed' } },
  render: () => (
    <div className="mx-auto max-w-md p-4">
      <GameGiftCard gameId="game-done" title="Семейный круг" status="COMPLETED" participantsCount={3} />
    </div>
  ),
};

export const GiftCardArchived: Story = {
  name: 'Карточка игры: архив',
  parameters: { sweetSanta: { scenario: 'creator-archived' } },
  render: () => (
    <div className="mx-auto max-w-md p-4">
      <GameGiftCard gameId="game-done" title="Семейный круг" status="COMPLETED" participantsCount={3} archived />
    </div>
  ),
};

export const TreeOne: Story = {
  name: 'Елка: 1 участник',
  parameters: { sweetSanta: { scenario: 'empty' } },
  render: () => (
    <div className="mx-auto max-w-md p-4">
      <LobbyTree
        participants={[{
          id: 'solo',
          gameId: 'solo-game',
          userId: CREATOR_USER.id,
          name: 'John Connor',
          handle: '@john',
          joinedAt: '2026-12-29T04:46:00.000Z',
          isOffline: false,
        }]}
        status="DRAFT"
        selectedId={null}
        newIds={[]}
        onSelect={() => undefined}
      />
    </div>
  ),
};

export const TreeTwo: Story = {
  name: 'Елка: 2 участника',
  parameters: { sweetSanta: { scenario: 'creator-draft-short' } },
  render: () => {
    const participants = getMockGameDetails(CREATOR_USER.id, 'game-short').game?.participants ?? [];
    return (
      <div className="mx-auto max-w-md p-4">
        <LobbyTree
          participants={participants}
          status="DRAFT"
          selectedId={participants[0]?.id ?? null}
          newIds={[]}
          onSelect={() => undefined}
        />
      </div>
    );
  },
};

export const TreeReady: Story = {
  name: 'Елка: 3 участника',
  parameters: { sweetSanta: { scenario: 'creator-draft-ready' } },
  render: () => (
    <div className="mx-auto max-w-md p-4">
      <LobbyTree
        participants={readyParticipants()}
        status="DRAFT"
        selectedId={null}
        newIds={[]}
        onSelect={() => undefined}
      />
    </div>
  ),
};

export const TreeCompleted: Story = {
  name: 'Елка после жеребьевки',
  parameters: { sweetSanta: { scenario: 'creator-completed' } },
  render: () => (
    <div className="mx-auto max-w-md p-4">
      <LobbyTree
        participants={doneParticipants()}
        status="COMPLETED"
        selectedId={null}
        newIds={[]}
        onSelect={() => undefined}
      />
    </div>
  ),
};

export const OwnGift: Story = {
  name: 'Свой подарок',
  parameters: { sweetSanta: { scenario: 'creator-completed' } },
  render: () => {
    const me = doneParticipants().find((participant) => participant.userId === CREATOR_USER.id);
    if (!me) return <p className="p-4">Нет участника</p>;
    return (
      <div className="mx-auto max-w-md p-4">
        <ResultGift gameId="game-done" participant={me} />
      </div>
    );
  },
};

export const OfflineGift: Story = {
  name: 'Подарок оффлайн',
  parameters: { sweetSanta: { scenario: 'creator-completed' } },
  render: () => {
    const offline = doneParticipants().find((participant) => participant.isOffline);
    if (!offline) return <p className="p-4">Нет оффлайн-участника</p>;
    return (
      <div className="mx-auto max-w-md p-4">
        <ResultsView gameId="game-done" participant={offline} />
      </div>
    );
  },
};

export const AddOffline: Story = {
  name: 'Диалог оффлайн',
  parameters: { sweetSanta: { scenario: 'creator-draft-ready' } },
  render: () => (
    <div className="mx-auto max-w-md p-4">
      <AddOfflineParticipantDialog gameId="game-ready" />
    </div>
  ),
};

export const RenameParticipant: Story = {
  name: 'Диалог имени',
  parameters: { sweetSanta: { scenario: 'creator-draft-ready' } },
  render: () => {
    const participant = readyParticipants()[0];
    if (!participant) return <p className="p-4">Нет участника</p>;
    return (
      <div className="mx-auto max-w-md p-4">
        <EditOfflineParticipantDialog gameId="game-ready" participant={participant} />
      </div>
    );
  },
};

export const StopList: Story = {
  name: 'Стоп-лист',
  parameters: { sweetSanta: { scenario: 'creator-draft-ready' } },
  render: () => {
    const participants = readyParticipants();
    const participant = participants[0];
    if (!participant) return <p className="p-4">Нет участника</p>;
    return (
      <div className="mx-auto max-w-md p-4">
        <ExclusionModal gameId="game-ready" participant={participant} allParticipants={participants} />
      </div>
    );
  },
};

export const RenameGame: Story = {
  name: 'Переименовать игру',
  parameters: { sweetSanta: { scenario: 'creator-draft-ready' } },
  render: () => (
    <div className="mx-auto max-w-md p-4">
      <RenameGameDialog gameId="game-ready" title="Офисный обмен" />
    </div>
  ),
};

export const SettingsWithArchive: Story = {
  name: 'Настройки и архив',
  parameters: { sweetSanta: { scenario: 'creator-completed' } },
  render: () => (
    <div className="mx-auto max-w-md p-4">
      <AppSettings
        archiveAction={{
          archived: false,
          busy: false,
          onToggle: () => undefined,
        }}
      />
    </div>
  ),
};
