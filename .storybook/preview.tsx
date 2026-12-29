import type { Preview } from '@storybook/nextjs-vite';
import { HolidayProvider } from '@/components/providers/holiday-provider';
import { Toaster } from '@/components/ui/sonner';
import { MiniApp } from '@/stories/mini-app';
import { applyStoryScenario, type StoryTheme } from '@/stories/mocks/session';
import type { StoryScenario } from '@/stories/mocks/store';
import '@/app/globals.css';

type SweetSantaParams = {
  scenario?: StoryScenario;
  path?: string;
  shell?: boolean;
  holidayFound?: boolean;
};

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Тема Mini App',
      toolbar: {
        title: 'Тема',
        items: [
          { value: 'light', title: 'Светлая' },
          { value: 'dark', title: 'Темная' },
        ],
      },
    },
  },
  initialGlobals: {
    theme: 'light',
  },
  parameters: {
    layout: 'fullscreen',
    nextjs: {
      appDirectory: true,
    },
  },
  decorators: [
    (Story, context) => {
      const params = (context.parameters.sweetSanta ?? {}) as SweetSantaParams;
      const theme: StoryTheme = context.globals.theme === 'dark' ? 'dark' : 'light';
      const scenario = params.scenario ?? 'home-list';
      applyStoryScenario({
        scenario,
        path: params.path,
        theme,
        holidayFound: params.holidayFound,
      });
      document.documentElement.classList.toggle('dark', theme === 'dark');
      document.documentElement.lang = 'ru';

      return (
        <div className="min-h-screen bg-background text-foreground">
          <HolidayProvider key={`${scenario}:${params.path ?? ''}:${theme}:${String(params.holidayFound)}`}>
            {params.shell ? <MiniApp /> : <Story />}
            <Toaster />
          </HolidayProvider>
        </div>
      );
    },
  ],
};

export default preview;
