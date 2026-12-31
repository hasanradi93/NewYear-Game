import type { Filter, Slice } from '../analytics/slice';
import type { Office } from '../data/office';
import type { Message, YearRecords } from '../data/records';

/** What every section of the dashboard receives. */
export interface View {
  readonly year: number;
  readonly records: YearRecords;
  readonly slice: Slice;
  readonly filter: Filter;
  readonly office: Office;
  /** Draw the current section again after a small change. */
  redraw(): void;
  /** Ask the database for new records, then draw again. */
  reload(): Promise<void>;
  /** Load another year, for comparisons. */
  loadOther(year: number): Promise<YearRecords>;
  forget(message: Message): void;
}

export interface Section {
  readonly id: string;
  readonly title: string;
  draw(view: View): HTMLElement;
}
