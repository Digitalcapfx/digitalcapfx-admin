/** Widens literal types so the English strings only have to match the French shape, not its text. */
type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer R
    ? (...args: A) => Widen<R>
    : T extends readonly (infer U)[]
      ? readonly Widen<U>[]
      : T extends object
        ? { [K in keyof T]: Widen<T[K]> }
        : T;

/**
 * Declares one namespace of UI strings in both languages side by side.
 * The French object is the reference: the English one must have exactly the same keys
 * and function signatures, so a missing translation is a type error.
 */
export function defineMessages<T extends object>(messages: { fr: T; en: NoInfer<Widen<T>> }) {
  return messages as { fr: Widen<T>; en: Widen<T> };
}
