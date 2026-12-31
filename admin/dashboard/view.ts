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
  /** Ask the database again, then draw. */
  reload(): Promise<void>;
  /** Load another year, for comparisons. */
  loadOther(year: number): Promise<YearRecords>;
  /** Take deleted messages off the screen. */
  forget(messages: readonly Message[]): void;
}

export interface Section {
  readonly id: string;
  readonly title: string;
  draw(view: View): HTMLElement;
}
