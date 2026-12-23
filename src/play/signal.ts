/** A light notice for what changes on every frame, without going through React. Whoever arrives later gets the last value. */
export class Signal<T extends unknown[]> {
  private subs = new Set<(...a: T) => void>()
  last: T | null = null
  on(f: (...a: T) => void) {
    this.subs.add(f)
    if (this.last) f(...this.last)
    return () => void this.subs.delete(f)
  }
  emit(...a: T) {
    this.last = a
    this.subs.forEach((f) => f(...a))
  }
}
