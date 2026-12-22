export class HitStop {
  timeScale = 1;

  /** `after` runs a function once, some real seconds from now. */
  constructor(private readonly after: (seconds: number, run: () => void) => void) {}

  hit(seconds: number): void {
    const before = this.timeScale; // a second hit during the freeze saves 0 here
    this.timeScale = 0;
    this.after(seconds, () => { this.timeScale = before; });
  }
}
