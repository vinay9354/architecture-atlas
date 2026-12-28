import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import remarkMermaid from './plugins/remark-mermaid';

const repository = 'https://github.com/vinay9354/architecture-atlas';

const config: Config = {
  title: 'Architecture Atlas',
  tagline: 'Learn technology architecture by seeing it work',
  url: 'https://vinay9354.github.io',
  baseUrl: '/architecture-atlas/',
  trailingSlash: true,
  favicon: 'img/favicon.svg',

  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  onDuplicateRoutes: 'throw',
  markdown: {hooks: {onBrokenMarkdownLinks: 'throw', onBrokenMarkdownImages: 'throw'}},

  future: {v4: true, faster: true},

  presets: [
    [
      'classic',
      {
        docs: {
          routeBasePath: 'learn',
          sidebarPath: './sidebars.ts',
          beforeDefaultRemarkPlugins: [remarkMermaid],
        },
        blog: false,
        theme: {customCss: './src/css/custom.css'},
      } satisfies Preset.Options,
    ],
  ],

  plugins: [
    // Docusaurus shares code used by half of all pages. On a small site that rounds down to one page, which
    // would send every lesson's visuals to every reader.
    function shareOnlySharedCode() {
      return {
        name: 'share-only-shared-code',
        configureWebpack(config, isServer) {
          const split = config.optimization?.splitChunks;
          const common = split && (split.cacheGroups?.common as {minChunks?: number} | undefined);
          if (isServer || !common) return {};
          const minChunks = Math.max(2, Math.ceil(common.minChunks ?? 2));
          return {optimization: {splitChunks: {cacheGroups: {common: {minChunks}}}}};
        },
      };
    },
  ],

  themeConfig: {
    colorMode: {respectPrefersColorScheme: true},
    navbar: {
      title: 'Architecture Atlas',
      logo: {alt: '', src: 'img/logo.svg', srcDark: 'img/logo-dark.svg'},
      items: [
        {type: 'docSidebar', sidebarId: 'learn', label: 'Learn', position: 'left'},
        {type: 'search', position: 'right'},
        {href: repository, label: 'GitHub', position: 'right'},
      ],
    },
    footer: {
      copyright:
        `Text and diagrams: <a href="${repository}/blob/main/LICENSE-DOCS.md">CC BY 4.0</a>. ` +
        `Code: <a href="${repository}/blob/main/LICENSE">MIT</a>. ` +
        'Lessons are drafted with AI help; each page says whether a person has reviewed it.',
    },
    tableOfContents: {minHeadingLevel: 2, maxHeadingLevel: 3},
  } satisfies Preset.ThemeConfig,
};

export default config;
