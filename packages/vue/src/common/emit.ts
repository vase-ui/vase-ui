type Arguments<Payload> = Payload extends unknown[] ? Payload : never;

/** The `emit` that `defineEmits<Emits>()` gives. `Name` picks some of its events. */
export type EmitOf<Emits, Name extends keyof Emits = keyof Emits> = {
  [Key in Name]: (emit: (event: Key, ...payload: Arguments<Emits[Key]>) => void) => void;
}[Name] extends (emit: infer Emit) => void
  ? Emit
  : never;
