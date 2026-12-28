import {useDoc} from '@docusaurus/plugin-content-docs/client';
import styles from './LessonHeader.module.css';

/** Lesson fields in the front matter. tests/content.test.ts checks them for every page. */
export interface LessonFields {
  level: 'beginner' | 'intermediate' | 'advanced';
  minutes: number;
  /** Where the facts were last checked against the sources, as YYYY-MM-DD. */
  checked: string;
  /** GitHub name of the person who reviewed the page. Leave it out until someone has. */
  reviewed_by?: string;
}

const day = new Intl.DateTimeFormat('en-GB', {dateStyle: 'long', timeZone: 'UTC'});

export default function LessonHeader() {
  const {frontMatter} = useDoc();
  const {level, minutes, checked, reviewed_by: reviewer} = frontMatter as unknown as LessonFields;
  if (!level) return null;
  return (
    <div className={styles.header} data-pagefind-ignore>
      <p className={styles.facts}>
        <span data-pagefind-filter="Level">{level[0]!.toUpperCase() + level.slice(1)}</span>
        <span>About {minutes} minutes</span>
        <span>Facts checked {day.format(new Date(checked))}</span>
      </p>
      <p className={reviewer ? styles.reviewed : styles.unreviewed}>
        {reviewer ? (
          <>
            <strong>Reviewed</strong> by {reviewer}.
          </>
        ) : (
          <>
            <strong>Not reviewed yet.</strong> This lesson was drafted with AI help and checked against the sources
            below. No person has reviewed it.
          </>
        )}
      </p>
    </div>
  );
}
