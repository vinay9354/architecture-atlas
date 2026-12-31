import {useEffect, useState} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import styles from './styles.module.css';
import {enableShorterSearch} from './shorter-search';

interface SearchDialog extends HTMLElement {
  open(): void;
}

let dialog: Promise<SearchDialog> | undefined;

/** Pagefind's own search dialog. Nothing is downloaded until the reader opens it. */
export default function SearchBar() {
  const base = useBaseUrl('/');
  const [failed, setFailed] = useState(false);

  const open = async (): Promise<void> => {
    try {
      dialog ??= loadDialog(base);
      (await dialog).open();
      setFailed(false);
    } catch {
      dialog = undefined;
      setFailed(true); // the index exists only after `pnpm build`
    }
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        void open();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  return (
    <button type="button" className={`atlas-button ${styles.button}`} onClick={() => void open()}>
      {failed ? 'Search unavailable' : 'Search'}
    </button>
  );
}

async function loadDialog(base: string): Promise<SearchDialog> {
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = `${base}pagefind/pagefind-component-ui.css`;
  const script = document.createElement('script');
  script.type = 'module';
  script.src = `${base}pagefind/pagefind-component-ui.js`;
  await Promise.all(
    [style, script].map(
      (element) =>
        new Promise((resolve, reject) => {
          element.addEventListener('load', resolve);
          element.addEventListener('error', reject);
          document.head.append(element);
        }),
    ),
  );
  const config = document.createElement('pagefind-config');
  config.setAttribute('bundle-path', `${base}pagefind/`);
  config.setAttribute('base-url', base);
  const modal = document.createElement('pagefind-modal') as SearchDialog;
  document.body.append(config, modal);
  await customElements.whenDefined('pagefind-modal');
  enableShorterSearch(modal, `${base}pagefind/`);
  return modal;
}
