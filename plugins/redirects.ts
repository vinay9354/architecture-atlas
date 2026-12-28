/**
 * Writes a small page at every version 1 address in redirects.json that sends the reader to the new page. GitHub
 * Pages cannot redirect on the server. The build fails when a target does not exist.
 */
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import type {LoadContext, Plugin} from '@docusaurus/types';

/** The old glossary was one page. Its sections are pages now, so `glossary/#testing` goes to `glossary/testing/`. */
const SPLIT = '/start-here/glossary/';

export function redirectPage(target: string, origin: string, split = false): string {
  const go = split
    ? `location.replace(${JSON.stringify(target)}+(location.hash.length>1?location.hash.slice(1).replace(/[^a-z0-9-]/g,'')+'/':''))`
    : `location.replace(${JSON.stringify(target)}+location.search+location.hash)`;
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>This page has moved</title>
<link rel="canonical" href="${origin}${target}">
<meta name="robots" content="noindex">
<script>${go}</script>
<meta http-equiv="refresh" content="0; url=${target}">
<p>This page has moved to <a href="${target}">${target}</a>.</p>
</html>
`;
}

export default function redirects({siteDir, siteConfig, baseUrl}: LoadContext): Plugin {
  return {
    name: 'redirects',
    async postBuild({outDir}) {
      const map = JSON.parse(readFileSync(join(siteDir, 'redirects.json'), 'utf8')) as Record<string, string>;
      for (const [from, to] of Object.entries(map)) {
        if (!existsSync(join(outDir, to, 'index.html')))
          throw new Error(`redirects.json: ${from} leads to ${to}, which does not exist.`);
        const folder = join(outDir, from);
        if (existsSync(join(folder, 'index.html')))
          throw new Error(`redirects.json: ${from} is a page now, so it cannot redirect.`);
        mkdirSync(folder, {recursive: true});
        writeFileSync(join(folder, 'index.html'), redirectPage(baseUrl + to.slice(1), siteConfig.url, from === SPLIT));
      }
    },
  };
}
