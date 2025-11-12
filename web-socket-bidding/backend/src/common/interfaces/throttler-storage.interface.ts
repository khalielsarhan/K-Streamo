/**
 * Defines the storage operations for throttling.
 * You can implement this using Redis, in-memory, or any key-value store.
 */
export interface ThrottlerStorage {
  /**
   * Get the current request count for the given key.
   */
  get(key: string): Promise<number>;

  /**
   * Increment the request count for the given key, with expiration (TTL in seconds).
   */
  increment(key: string, ttl: number): Promise<void>;
}
export const ThrottlerStorage = Symbol('ThrottlerStorage');
