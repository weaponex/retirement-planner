// Today's dollars or the estate's own (those of the second death year), for
// Goal 2 and the Estate chart. One choice drives both, so they always agree
// (RA10, RA11).
import { SegmentedChoice } from '../inputs/SegmentedChoice';

export type Dollars = 'today' | 'future';

export function DollarsChoice({
  year,
  value,
  onChange,
  legend,
}: {
  year: number;
  value: Dollars;
  onChange: (d: Dollars) => void;
  legend: string;
}) {
  return (
    <SegmentedChoice<Dollars>
      legend={legend}
      hideLegend
      options={[
        { value: 'today', label: 'Today’s dollars' },
        { value: 'future', label: `${year} dollars` },
      ]}
      value={value}
      onChange={onChange}
    />
  );
}
