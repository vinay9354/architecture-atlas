import type {ComponentProps} from 'react';

/** A wide table scrolls sideways on a phone, so keyboard users must be able to reach it. */
export default function Table(props: ComponentProps<'table'>) {
  return (
    <div className="atlas-table" tabIndex={0} role="group" aria-label="Table">
      <table {...props} />
    </div>
  );
}

/** The empty corner of a table with row and column names is not the header of anything. */
export function HeaderCell(props: ComponentProps<'th'>) {
  return props.children ? <th {...props} /> : <td {...props} />;
}
