import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { HolidayDecor } from '@/components/holiday/holiday-decor';
import { HomeHeader, HomeGamesTitle } from '@/components/holiday/home-header';
import { AchievementsDialog } from '@/components/holiday/achievements-dialog';
import { AppSettings } from '@/components/holiday/app-settings';

const meta = {
  title: 'Компоненты/Праздник',
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Header: Story = {
  name: 'Шапка главной',
  render: () => (
    <div className="relative mx-auto max-w-md p-4 pt-10">
      <HolidayDecor />
      <HomeHeader firstName="John" />
      <div className="mt-4">
        <HomeGamesTitle />
      </div>
    </div>
  ),
};

export const Snow: Story = {
  name: 'Снег и декор',
  render: () => (
    <div className="relative min-h-screen">
      <HolidayDecor />
      <p className="relative z-10 p-6">Декор не перехватывает нажатия.</p>
    </div>
  ),
};

export const SecretsGallery: Story = {
  name: 'Секреты и достижения',
  parameters: {
    sweetSanta: { scenario: 'home-list', holidayFound: true },
  },
  render: () => (
    <div className="mx-auto max-w-md p-4">
      <AchievementsDialog />
    </div>
  ),
};

export const Settings: Story = {
  name: 'Настройки эффектов',
  render: () => (
    <div className="mx-auto max-w-md p-4">
      <AppSettings />
    </div>
  ),
};

export const MotionOff: Story = {
  name: 'Без движения',
  render: () => {
    window.localStorage.setItem('sweet-santa:holiday:motion:v1:user-creator', 'off');
    return (
      <div className="relative mx-auto max-w-md p-4 pt-10">
        <HolidayDecor />
        <HomeHeader firstName="John" />
      </div>
    );
  },
};
