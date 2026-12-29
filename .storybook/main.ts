import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { StorybookConfig } from '@storybook/nextjs-vite';
import { mergeConfig, type PluginOption } from 'vite';

const dirname = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.resolve(dirname, '../src');

function flattenPlugins(plugins: PluginOption[] | undefined): PluginOption[] {
  if (!plugins) return [];
  return plugins.flatMap((plugin) => (Array.isArray(plugin) ? flattenPlugins(plugin) : [plugin]));
}

const config: StorybookConfig = {
  stories: ['../src/stories/**/*.stories.@(ts|tsx)'],
  framework: {
    name: '@storybook/nextjs-vite',
    options: {},
  },
  async viteFinal(viteConfig) {
    const navigationMock = path.resolve(srcDir, 'stories/mocks/navigation.ts');
    const linkMock = path.resolve(srcDir, 'stories/mocks/link.tsx');
    const mocksPlugin: PluginOption = {
      name: 'sweet-santa-storybook-next-mocks',
      enforce: 'pre',
      resolveId(id) {
        // штатный mock Storybook не знает наш путь /game/[id]
        if (id === 'next/navigation') return navigationMock;
        if (id === 'next/link') return linkMock;
        return null;
      },
      transform(code, id) {
        const normalized = id.replace(/\\/g, '/');
        if (!normalized.includes('/src/') || normalized.includes('/src/stories/mocks/')) return null;
        let next = code;
        next = next.replace(/from ['"]next\/navigation['"]/g, "from '/src/stories/mocks/navigation.ts'");
        next = next.replace(/from ['"]next\/link['"]/g, "from '/src/stories/mocks/link.tsx'");
        if (next === code) return null;
        return { code: next, map: null };
      },
    };
    const merged = mergeConfig(viteConfig, {
      resolve: {
        alias: [
          { find: '@/app/actions/auth', replacement: path.resolve(srcDir, 'stories/mocks/actions/auth.ts') },
          { find: '@/app/actions/game', replacement: path.resolve(srcDir, 'stories/mocks/actions/game.ts') },
          { find: '@/app/actions/draw', replacement: path.resolve(srcDir, 'stories/mocks/actions/draw.ts') },
          { find: '@/app/actions/exclusion', replacement: path.resolve(srcDir, 'stories/mocks/actions/exclusion.ts') },
          { find: '@/app/actions/holiday', replacement: path.resolve(srcDir, 'stories/mocks/actions/holiday.ts') },
          {
            find: '@/components/providers/telegram-provider',
            replacement: path.resolve(srcDir, 'stories/mocks/telegram-provider.tsx'),
          },
          { find: '@', replacement: srcDir },
        ],
      },
    });

    merged.plugins = [mocksPlugin, ...flattenPlugins(merged.plugins as PluginOption[] | undefined)];

    const existingAlias = merged.resolve?.alias;
    const aliasList = Array.isArray(existingAlias)
      ? existingAlias
      : Object.entries(existingAlias ?? {}).map(([find, replacement]) => ({ find, replacement }));
    merged.resolve = {
      ...merged.resolve,
      alias: [
        { find: 'next/navigation', replacement: navigationMock },
        { find: 'next/link', replacement: linkMock },
        ...aliasList.filter((item) => {
          const find = typeof item === 'object' && item && 'find' in item ? item.find : item;
          return find !== 'next/navigation' && find !== 'next/link';
        }),
      ],
    };

    const include = (merged.optimizeDeps?.include ?? []).filter((item) => item !== 'next/navigation');
    const exclude = new Set([...(merged.optimizeDeps?.exclude ?? []), 'next/navigation', 'next/link']);
    merged.optimizeDeps = {
      ...merged.optimizeDeps,
      include,
      exclude: [...exclude],
    };

    return merged;
  },
};

export default config;
