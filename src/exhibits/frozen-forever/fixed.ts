/** Freezes the game for a moment on a hit. Overlapping hits are safe. */
export class HitStop {
  private left = 0;

  /** The longest freeze wins. They do not add up. */
  hit(seconds: number): void {
    this.left = Math.max(this.left, seconds);
  }

  /** Call once per frame with REAL time. Multiply game time by the result. */
  update(realDt: number): number {
    if (this.left <= 0) return 1;
    this.left -= realDt;
    return 0;
  }
}
