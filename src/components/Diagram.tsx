import type {Description} from '../../plugins/describe-diagram';

interface Props {
  svg: string;
  title: string;
  /** A Description as JSON. */
  text: string;
}

/** An SVG drawn while the site was built, with the same content as text. See plugins/remark-mermaid.ts. */
export default function Diagram({svg, title, text}: Props) {
  const {ordered, lines} = JSON.parse(text) as Description;
  const List = ordered ? 'ol' : 'ul';
  return (
    <figure className="atlas-figure" data-pagefind-ignore>
      {/* A wide diagram scrolls sideways on a phone, so keyboard users must be able to reach it. */}
      <div
        className="atlas-diagram"
        role="img"
        aria-label={title}
        tabIndex={0}
        dangerouslySetInnerHTML={{__html: svg}}
      />
      {lines.length > 0 && (
        <details className="atlas-diagram-text">
          <summary>Diagram as text</summary>
          <List>
            {lines.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </List>
        </details>
      )}
    </figure>
  );
}
