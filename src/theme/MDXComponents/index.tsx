import MDXComponents from '@theme-original/MDXComponents';
import Diagram from '@site/src/components/Diagram';
import Quiz from '@site/src/components/Quiz';
import Table, {HeaderCell} from '@site/src/components/Table';

/** Components every lesson can use without importing them. */
export default {...MDXComponents, Diagram, Quiz, table: Table, th: HeaderCell};
