import {ThemeClassNames} from '@docusaurus/theme-common';
import {useDoc} from '@docusaurus/plugin-content-docs/client';
import Heading from '@theme/Heading';
import MDXContent from '@theme/MDXContent';
import type {Props} from '@theme/DocItem/Content';
import clsx from 'clsx';
import LessonHeader from '@site/src/components/LessonHeader';

/** The title, then the lesson facts and review status, then the text. */
export default function DocItemContent({children}: Props) {
  const {metadata} = useDoc();
  return (
    <div className={clsx(ThemeClassNames.docs.docMarkdown, 'markdown')} data-pagefind-body>
      <Heading as="h1">{metadata.title}</Heading>
      <LessonHeader />
      <MDXContent>{children}</MDXContent>
    </div>
  );
}
