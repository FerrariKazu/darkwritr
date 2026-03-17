import { Predicate } from "./ts-util";

/**
 * Retrieves the value of a given nested key in an object.
 * @param object - The object to search within
 * @param keyPath - Array of key names sorted from top to bottom
 * @returns The value at the specified key path, may be a reference and is not copied
 */
export function findNestedValue(object: object, keyPath: string[]): unknown {
  let currentValue = object;
  for (const key of keyPath) {
    currentValue = currentValue[key as keyof typeof currentValue];
  }
  return currentValue;
}

/**
 * Recursively traverses an object to get every possible key path.
 * @param object - The object to traverse
 * @param predicate - Optional function to filter values
 * @returns A 2-dimensional array containing key paths
 */
export function getRecursiveKeyPaths(object: object, predicate?: Predicate): string[][] {
  const keyPaths: string[][] = [];
  
  /**
   * Recursive helper function to search through nested objects
   * @param currentKeys - Current path of keys being traversed
   */
  const search = (currentKeys: string[]) => {
    // If no predicate is provided or the value matches the predicate, add the key path
    if (predicate === undefined) {
      keyPaths.push(currentKeys);
    } else if (predicate(findNestedValue(object, currentKeys))) {
      keyPaths.push(currentKeys);
    }
    
    // Get the current value and continue traversing if it's a non-array object
    const nextValue = findNestedValue(object, currentKeys);
    if (typeof nextValue === "object" && !Array.isArray(nextValue)) {
      for (const key in nextValue) {
        search(currentKeys.concat(key));
      }
    }
  };
  
  // Start the search from each top-level key
  for (const key in object) {
    search([key]);
  }
  
  return keyPaths;
}

/**
 * Type definition for any object with string keys
 */
export type AnyObject = { [key: string]: any };

/**
 * Deeply assigns a value to a nested object property
 * Creates intermediate objects as needed
 * 
 * @param destination - The object to modify
 * @param keyPath - Path of keys to the target property
 * @param value - The value to assign
 * @returns The modified destination object
 */
export function deepAssignProperty<DestType extends object, ValueType>(
  destination: DestType,
  keyPath: string[],
  value: ValueType,
): DestType {
  let currentStep: AnyObject = destination;
  
  for (let keyIndex = 0; keyIndex < keyPath.length; keyIndex++) {
    const key = keyPath[keyIndex];
    
    // If we're at the final key, assign the value
    if (keyIndex === keyPath.length - 1) {
      Object.defineProperty<AnyObject>(currentStep, key, {
        value,
        configurable: true,
        enumerable: true,
        writable: true,
      });
      break;
    } 
    // If the intermediate object doesn't exist or is empty, create it
    else if (currentStep[key] === undefined || Object.keys(currentStep[key]).length === 0) {
      Object.defineProperty<AnyObject>(currentStep, key, {
        value: {},
        configurable: true,
        enumerable: true,
        writable: true,
      });
      currentStep = currentStep[key];
    } 
    // Otherwise, continue to the next level
    else {
      currentStep = currentStep[key];
    }
  }
  
  return destination;
}