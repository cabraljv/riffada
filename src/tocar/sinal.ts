/** Aviso leve para o que muda a cada quadro, sem passar pelo React. Quem chega depois recebe o último valor. */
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
