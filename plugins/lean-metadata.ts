/**
 * Every page loads one file with the sidebars and a list of all documents. Docusaurus adds the description of every
 * document to it, for cards that this site does not use. Without them, each page sends about 20 KB less.
 */
import {join} from 'node:path';
import type {Plugin} from '@docusaurus/types';

export default function leanMetadata(): Plugin {
  return {
    name: 'lean-metadata',
    configureWebpack: () => ({
      module: {
        rules: [
          {
            test: /[/\\]p[/\\][^/\\]*\.json$/,
            include: /docusaurus-plugin-content-docs/,
            use: join(__dirname, 'lean-metadata-loader.js'),
          },
        ],
      },
    }),
  };
}
