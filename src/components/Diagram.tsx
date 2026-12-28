/** An SVG drawn while the site was built. See plugins/remark-mermaid.ts. */
export default function Diagram({svg}: {svg: string}) {
  // A wide diagram scrolls sideways on a phone, so keyboard users must be able to reach it.
  return <div className="atlas-diagram" tabIndex={0} dangerouslySetInnerHTML={{__html: svg}} />;
}
