/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Removes the first parameter of given function type.
 * Useful for creating function types that omit the first parameter (e.g., for binding).
 * 
 * @template Func - Function type to transform
 * @returns Function type with first parameter removed
 */
export type OmitFirstParameter<Func extends (...args: any[]) => any> =
  Func extends (first: any, ...rest: infer Rest) => infer Return
    ? (...args: Rest) => Return
    : never;

/**
 * Gets the last argument from a function signature.
 * Useful for extracting specific parameter types from function signatures.
 * 
 * @template Func - Function type to analyze
 * @returns Type of the last parameter
 */
export type GetLastArg<Func extends (...args: any[]) => any> =
  Parameters<Func> extends [...unknown[], infer Last] ? Last : never;

/**
 * Defines a predicate function that takes a value type and any number of additional arguments.
 * Commonly used for filtering and validation functions.
 * 
 * @template ValueType - Type of the value parameter (defaults to unknown)
 * @template ArgsType - Tuple containing any additional parameters (defaults to empty tuple)
 */
export type Predicate<ValueType = unknown, ArgsType extends any[] = []> = (
  value: ValueType,
  ...args: ArgsType
) => boolean;

/**
 * Predicate function that includes an index parameter.
 * Useful for array filtering where index is needed.
 * 
 * @template ValueType - Type of the value parameter (defaults to unknown)
 */
export type IndexedPredicate<ValueType = unknown> = Predicate<
  ValueType,
  [index: number]
>;

/**
 * Converts a type to a Promise type.
 * If the type is already a Promise, it's returned as-is.
 * Otherwise, it's wrapped in a Promise.
 * 
 * @template Type - Type to convert to Promise
 */
export type Promisfy<Type> =
  Type extends Promise<Awaited<Type>> ? Type : Promise<Type>;

/**
 * Converts a function to return a Promise.
 * Wraps the return type of a function in a Promise.
 * 
 * @template Func - Function type to transform
 */
export type PromisfyFunction<Func extends (...args: any[]) => any> = (
  ...args: Parameters<Func>
) => Promisfy<ReturnType<Func>>;

/**
 * Excludes function properties from an object type.
 * Useful for creating types that only include data properties.
 * 
 * @template Obj - Object type to filter (must extend Record<string, any>)
 */
export type ExcludeFunctions<Obj extends Record<string, any>> = {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
  [Key in keyof Obj]: Obj[Key] extends Function ? never : Key
}

/**
 * Gets keys from an object type that are not functions.
 * Useful for iterating over data properties only.
 * 
 * @template T - Object type to extract keys from (must extend Record<string, any>)
 */
export type KeysExceptFunctions<T extends Record<string, any>> = ExcludeFunctions<T>[keyof T];

/**
 * Represents an operation that can either succeed with a result or fail with an error.
 * Provides a type-safe way to handle operations that might fail.
 * 
 * @template T - Type of the successful result
 * @template E - Type of the error (defaults to Error)
 */
export type Optional<T, E extends Error = Error> = 
  { result: T, error?: undefined } | 
  { error: E }