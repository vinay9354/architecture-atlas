import {lazy, Suspense, useEffect, useRef, useState, type ComponentType, type ReactNode} from 'react';
import styles from './LazyVisual.module.css';

/** Loads a visual's script only when the reader gets close to it. `children` is the text version.
 *  Without it, the page itself must have a worked example as text. */
export function lazyVisual(load: () => Promise<{default: ComponentType}>) {
  const Visual = lazy(load);
  return function LazyVisual({children}: {children?: ReactNode}) {
    const place = useRef<HTMLDivElement>(null);
    const [near, setNear] = useState(false);

    useEffect(() => {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setNear(true);
            observer.disconnect();
          }
        },
        {rootMargin: '600px'},
      );
      observer.observe(place.current!);
      return () => observer.disconnect();
    }, []);

    const waiting = (
      <p className={styles.waiting}>
        The interactive version loads here if JavaScript is on.
        {!children && ' The worked example below shows the same model with fixed numbers.'}
      </p>
    );
    return (
      <>
        <div ref={place} className={styles.place}>
          {near ? (
            <Suspense fallback={waiting}>
              <Visual />
            </Suspense>
          ) : (
            waiting
          )}
        </div>
        {children && (
          <details>
            <summary>Read what the simulator shows as text</summary>
            {children}
          </details>
        )}
      </>
    );
  };
}
