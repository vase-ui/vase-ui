/** The value that a root takes: an array of values with `multiple`. */
export type SelectValue<Value, Multiple extends boolean | undefined> = Multiple extends true
  ? readonly Value[]
  : Value;

/** The value that a root gives: an array of values with `multiple`, else a value or `null`. */
export type SelectOutputValue<Value, Multiple extends boolean | undefined> = Multiple extends true
  ? Value[]
  : Value | null;
