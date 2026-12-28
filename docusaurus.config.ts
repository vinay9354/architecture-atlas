import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import leanMetadata from './plugins/lean-metadata';
import redirects from './plugins/redirects';
import remarkHeadingIds from './plugins/remark-heading-ids';
import remarkMermaid from './plugins/remark-mermaid';

/** Code colors, taken from the site's own colors so that they are readable in the light and the dark theme. */
const codeColors = {
  plain: {color: 'var(--atlas-ink)', backgroundColor: 'var(--atlas-surface)'},
  styles: [
    {types: ['comment', 'prolog', 'cdata', 'punctuation', 'operator'], style: {color: 'var(--atlas-muted)'}},
    {types: ['keyword', 'function', 'class-name', 'tag', 'atrule', 'property'], style: {color: 'var(--atlas-brand)'}},
    {types: ['string', 'char', 'attr-value', 'url'], style: {color: 'var(--atlas-wait)'}},
    {types: ['number', 'boolean', 'constant'], style: {color: 'var(--atlas-stop)'}},
  ],
};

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
  markdown: {format: 'detect', hooks: {onBrokenMarkdownLinks: 'throw', onBrokenMarkdownImages: 'throw'}},

  future: {v4: true, faster: true},

  presets: [
    [
      'classic',
      {
        docs: {
          routeBasePath: '/',
          sidebarPath: './sidebars.ts',
          beforeDefaultRemarkPlugins: [remarkMermaid, remarkHeadingIds],
          editUrl: `${repository}/edit/main/`,
        },
        blog: false,
        theme: {customCss: './src/css/custom.css'},
      } satisfies Preset.Options,
    ],
  ],

  plugins: [
    leanMetadata,
    redirects,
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
        {type: 'docSidebar', sidebarId: 'visuals', label: 'Visualize', position: 'left'},
        {type: 'docSidebar', sidebarId: 'practice', label: 'Practice', position: 'left'},
        {type: 'docSidebar', sidebarId: 'cases', label: 'Case studies', position: 'left'},
        {to: '/paths/', label: 'Paths', position: 'left'},
        {type: 'search', position: 'right'},
        {href: repository, label: 'GitHub', position: 'right'},
      ],
    },
    footer: {
      copyright:
        `Text and diagrams: <a href="${repository}/blob/main/LICENSE-DOCS.md">CC BY 4.0</a>. ` +
        `Code: <a href="${repository}/blob/main/LICENSE">MIT</a>. ` +
        'Lessons are drafted with AI help; each page says whether a person has reviewed it. ' +
        '<a href="/architecture-atlas/about/">About this site</a>',
    },
    prism: {theme: codeColors, darkTheme: codeColors},
    tableOfContents: {minHeadingLevel: 2, maxHeadingLevel: 3},
  } satisfies Preset.ThemeConfig,
};

export default config;
