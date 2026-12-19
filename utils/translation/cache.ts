/** Keeps the most recently used values in memory only. */
export class RecentCache<T> {
  #values = new Map<string, T>();

  constructor(private readonly maxSize: number) {}

  get(key: string): T | undefined {
    const value = this.#values.get(key);
    if (value !== undefined) this.set(key, value);
    return value;
  }

  set(key: string, value: T): void {
    this.#values.delete(key);
    this.#values.set(key, value);
    if (this.#values.size > this.maxSize) this.#values.delete(this.#values.keys().next().value!);
  }
}
