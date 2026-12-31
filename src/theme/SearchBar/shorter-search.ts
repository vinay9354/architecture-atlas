/** Try topic words first, then leave out one word (it may not occur in the index).
 * Bound the work for pasted sentences. Never return the original or a query made of filler. */
const filler = new Set(
  'a an the how what why when where which can could should would do does did is are was were i we my our me to of for in on with and please avoid stop'.split(
    ' ',
  ),
);
export function shorterSearches(query: string): string[] {
  const words = query.trim().split(/\s+/);
  if (words.length < 2) return [];
  const keywords = words
    .map((w) => w.replace(/^[^\p{L}\p{N}]+|[?!,;:.]+$/gu, ''))
    .filter((w) => w && !filler.has(w.toLowerCase()))
    .slice(-6);
  const candidates = [
    keywords,
    ...keywords.map((_, i) => keywords.filter((_, j) => j !== i)),
    ...keywords
      .slice()
      .reverse()
      .map((w) => [w]),
  ];
  return [...new Set(candidates.filter((ws) => ws.length > 0 && ws.length < words.length).map((ws) => ws.join(' ')))];
}

type Results = {results: unknown[]};
interface SearchInstance {
  searchTerm: string;
  on(event: 'results', callback: (result: Results) => void): void;
  on(event: 'search', callback: () => void): void;
  triggerSearch(term: string): void;
}
interface PagefindWindow extends Window {
  PagefindComponents: {getInstanceManager(): {getInstance(name: string): SearchInstance}};
}

/** The native modal still owns input, focus, summaries and results. Probe its same lazy index
 * only for a miss. Don't briefly show empty results for each candidate, or overwrite a newer edit. */
export function enableShorterSearch(modal: HTMLElement, bundle: string) {
  const instance = (window as PagefindWindow & typeof window).PagefindComponents.getInstanceManager().getInstance(
    'default',
  );
  const note = document.createElement('p');
  note.hidden = true;
  note.setAttribute('role', 'status');
  modal.querySelector('pagefind-modal-body')!.prepend(note);
  let version = 0;
  function reset() {
    version++;
    note.hidden = true;
    note.textContent = '';
  }
  modal.addEventListener('input', reset);
  instance.on('search', reset);
  instance.on('results', async ({results}) => {
    if (results.length) return;
    const original = instance.searchTerm;
    const terms = shorterSearches(original);
    const current = ++version;
    const stillCurrent = () =>
      current === version && modal.querySelector('dialog')?.open && modal.querySelector('input')?.value === original;
    if (!terms.length || !stillCurrent()) return;
    try {
      const api: {search(term: string): Promise<Results>} = await import(
        /* webpackIgnore: true */ `${bundle}pagefind.js`
      );
      for (const term of terms) {
        if (!stillCurrent()) return;
        const hits = await api.search(term);
        if (!hits.results.length) continue;
        if (!stillCurrent()) return;
        instance.triggerSearch(term);
        note.textContent = `No results for “${original}”. Showing results for the shorter search “${term}”.`;
        note.hidden = false;
        return;
      }
    } catch {
      /* Keep Pagefind's original zero-results message if another search is unavailable. */
    }
  });
}
