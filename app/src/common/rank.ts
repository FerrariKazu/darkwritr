import { generateKeyBetween } from "fractional-indexing";

/**
 * Rank class for managing fractional indexing
 * Used to maintain ordered lists without requiring re-indexing
 */
export class Rank {
  /**
   * Create a default rank (middle of the range)
   * @returns New Rank instance with default value
   */
  static default(): Rank {
    return new Rank(generateKeyBetween(null, null));
  }

  /**
   * Convert a rank to its string representation
   * @param rank - Rank instance or string to convert
   * @returns String representation of the rank
   */
  static stringify(rank: string | Rank): string {
    return rank instanceof Rank ? rank.get() : rank;
  }

  /**
   * Create a rank between two existing ranks
   * @param first - First rank (lower bound)
   * @param second - Second rank (upper bound)
   * @returns New Rank instance between the two bounds
   */
  static between(first: string | Rank, second: string | Rank): Rank {
    const lowerBound = Rank.lesserOne(first, second);
    const upperBound = Rank.greaterOne(first, second);
    
    if (lowerBound == null || upperBound == null) {
      throw new Error(
        "`Rank.between()` requires two ranks that are not equal.",
      );
    }
    
    return new Rank(generateKeyBetween(lowerBound, upperBound));
  }

  /**
   * Create a rank between this rank and another rank
   * @param other - Other rank to compare with
   * @returns New Rank instance between this and the other rank
   */
  between(other: string | Rank): Rank {
    const otherRank = Rank.stringify(other);
    return Rank.between(this, otherRank);
  }

  /**
   * Create a new Rank instance
   * @param rank - String representation of the rank
   */
  constructor(private _rank: string) {}

  /**
   * Get the string representation of this rank
   * @returns String representation of the rank
   */
  get(): string {
    return this._rank;
  }

  /**
   * Create the next rank (after this one)
   * @returns New Rank instance that comes after this one
   */
  next(): Rank {
    return new Rank(generateKeyBetween(this._rank, null));
  }

  /**
   * Create the previous rank (before this one)
   * @returns New Rank instance that comes before this one
   */
  prev(): Rank {
    return new Rank(generateKeyBetween(null, this._rank));
  }

  /**
   * Check if one rank is less than another
   * @param first - First rank to compare
   * @param second - Second rank to compare
   * @returns True if first rank is less than second rank
   */
  static lt(first: string | Rank, second: string | Rank): boolean {
    const _first = Rank.stringify(first);
    const _second = Rank.stringify(second);
    return _first < _second;
  }

  /**
   * Check if one rank is greater than another
   * @param first - First rank to compare
   * @param second - Second rank to compare
   * @returns True if first rank is greater than second rank
   */
  static gt(first: string | Rank, second: string | Rank): boolean {
    const _first = Rank.stringify(first);
    const _second = Rank.stringify(second);
    return _first > _second;
  }

  /**
   * Check if this rank is less than another rank
   * @param rank - Rank to compare with
   * @returns True if this rank is less than the other rank
   */
  lt(rank: string | Rank): boolean {
    return Rank.lt(this, rank);
  }

  /**
   * Check if this rank is greater than another rank
   * @param rank - Rank to compare with
   * @returns True if this rank is greater than the other rank
   */
  gt(rank: string | Rank): boolean {
    return Rank.gt(this, rank);
  }

  /**
   * Get the greater of two ranks
   * @param first - First rank to compare
   * @param second - Second rank to compare
   * @returns The greater rank, or null if ranks are equal
   */
  static greaterOne(first: string | Rank, second: string | Rank): string | null {
    const _first = Rank.stringify(first);
    const _second = Rank.stringify(second);
    
    if (_first === _second) return null;
    return _first < _second ? _second : _first;
  }

  /**
   * Get the lesser of two ranks
   * @param first - First rank to compare
   * @param second - Second rank to compare
   * @returns The lesser rank, or null if ranks are equal
   */
  static lesserOne(first: string | Rank, second: string | Rank): string | null {
    const _first = Rank.stringify(first);
    const _second = Rank.stringify(second);
    
    if (_first === _second) return null;
    return _first < _second ? _first : _second;
  }

  /**
   * Sort function for comparing two ranks
   * @param first - First rank to compare
   * @param second - Second rank to compare
   * @returns -1 if first < second, 1 if first > second, 0 if equal
   */
  static sorter(first: string | Rank, second: string | Rank): number {
    const _first = Rank.stringify(first);
    const _second = Rank.stringify(second);
    return _first < _second ? -1 : _first > _second ? 1 : 0;
  }

  /**
   * Convert this rank to its string representation
   * @returns String representation of this rank
   */
  toString(): string {
    return this._rank;
  }
}