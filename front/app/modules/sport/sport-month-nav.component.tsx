import { Icon } from '@components';
import { shiftYearMonth } from '@constants';

import { formatMonthLabel } from './sport.utils';

type SportMonthNavProps = {
  yearMonth: string;
  onChange: (yearMonth: string) => void;
};

/** Navigation mois — même pattern chrome que Travail / Comptes. */
export function SportMonthNav({ yearMonth, onChange }: SportMonthNavProps) {
  return (
    <div className="flex items-center gap-0.5">
      <button
        type="button"
        className="inline-flex size-9 items-center justify-center rounded-control text-fg-secondary hover:bg-subtle"
        aria-label="Mois précédent"
        onClick={() => onChange(shiftYearMonth(yearMonth, -1))}
      >
        <Icon name="chevron_left" className="text-icon-sm" />
      </button>
      <span className="min-w-0 max-w-[9rem] truncate px-1 text-center text-control font-medium tabular-nums sm:max-w-none sm:min-w-28">
        {formatMonthLabel(yearMonth)}
      </span>
      <button
        type="button"
        className="inline-flex size-9 items-center justify-center rounded-control text-fg-secondary hover:bg-subtle"
        aria-label="Mois suivant"
        onClick={() => onChange(shiftYearMonth(yearMonth, 1))}
      >
        <Icon name="chevron_right" className="text-icon-sm" />
      </button>
    </div>
  );
}
