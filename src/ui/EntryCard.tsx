// One entry in a section's list (UX25): an account, a workplace pension or a
// property. The same card everywhere: an icon, the name with a line of details,
// its amount, and Edit and Remove. In a narrow column the amount and the links
// go under the name.
import type { ReactNode } from 'react';

export function EntryList({ children }: { children: ReactNode }) {
  return (
    <div className="entries">
      <ul>{children}</ul>
    </div>
  );
}

export function EntryCard({
  icon,
  name,
  fullName = name,
  detail,
  extra,
  value,
  path,
  account,
  onOpen,
  onRemove,
}: {
  icon: ReactNode;
  name: string;
  /** The name Edit and Remove are read out with. */
  fullName?: string | undefined;
  detail: ReactNode;
  /** Between the name and the amount: an account's mix. */
  extra?: ReactNode;
  value: ReactNode;
  path: string;
  account?: string | undefined;
  onOpen(): void;
  onRemove(): void;
}) {
  return (
    <li className={extra ? 'entry with-extra' : 'entry'} data-path={path} data-account={account}>
      <span className="fp-icon fp-p" aria-hidden="true">
        {icon}
      </span>
      <div className="entry-main">
        <div className="entry-name">{name}</div>
        <div className="entry-detail">{detail}</div>
      </div>
      {extra && <div className="entry-extra">{extra}</div>}
      <div className="entry-value">{value}</div>
      <div className="entry-links">
        <button type="button" className="link" aria-label={`Edit ${fullName}`} onClick={onOpen}>
          Edit
        </button>
        <button type="button" className="link" aria-label={`Remove ${fullName}`} onClick={onRemove}>
          Remove
        </button>
      </div>
    </li>
  );
}
