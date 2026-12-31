import { formatDate, formatMonth } from './issues';
import type { IssueRef } from './types';

interface ArchiveSelectProps {
  /** 오래된 호부터 */
  refs: IssueRef[];
  index: number;
  onSelect: (index: number) => void;
}

export function ArchiveSelect({ refs, index, onSelect }: ArchiveSelectProps) {
  const months = new Map<string, { ref: IssueRef; i: number }[]>();
  refs.forEach((ref, i) => {
    const month = formatMonth(ref.date);
    months.set(month, [{ ref, i }, ...(months.get(month) ?? [])]);
  });

  return (
    <label className="archive">
      지난 호
      <select value={index} onChange={e => onSelect(Number(e.target.value))}>
        {Array.from(months)
          .reverse()
          .map(([month, items]) => (
            <optgroup key={month} label={month}>
              {items.map(({ ref, i }) => (
                <option key={ref.date} value={i}>
                  {formatDate(ref.date)}
                </option>
              ))}
            </optgroup>
          ))}
      </select>
    </label>
  );
}
