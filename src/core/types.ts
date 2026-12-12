export type Shift = 'am' | 'pm';
export const SHIFTS: Shift[] = ['am', 'pm'];

/** One milking. date is AD ISO "YYYY-MM-DD"; ml is integer millilitres; fat/snf are tenths of a percent (6.5% -> 65). */
export interface Entry {
  date: string;
  shift: Shift;
  ml: number;
  fat?: number | null;
  snf?: number | null;
  updatedAt: number;
}

/** A dairy rate, valid from `from` (inclusive) until the next rate's `from`. All money in paisa. */
export interface Rate {
  id: string;
  from: string;
  mode: 'flat' | 'fatsnf';
  perLitre: number; // flat: paisa per litre
  fatRate: number; // fatsnf: paisa per fat-% per litre
  snfRate: number; // fatsnf: paisa per SNF-% per litre
}

export type PeriodType = '15' | 'month';

export interface Payment {
  period: string; // period key, e.g. "2082-08-B"
  paisa: number;
  updatedAt: number;
}

export interface Feed {
  id: string;
  date: string;
  paisa: number;
  note: string;
}

export interface Settings {
  periodType: PeriodType;
  fatSnf: boolean;
}

export interface Data {
  entries: Entry[];
  rates: Rate[];
  payments: Payment[];
  feeds: Feed[];
  settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = { periodType: '15', fatSnf: false };

export function emptyData(): Data {
  return { entries: [], rates: [], payments: [], feeds: [], settings: { ...DEFAULT_SETTINGS } };
}
