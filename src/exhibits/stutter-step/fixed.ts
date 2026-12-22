/** Fixed-rate physics that still looks smooth at any frame rate. */
export class FixedStep {
  /** How far the picture is between the last two physics states, 0 to 1. */
  alpha = 0;
  private accumulator = 0;

  constructor(readonly step = 1 / 50, private readonly longestFrame = 0.25) {}

  /**
   * Returns how many physics steps to run this frame. Before each one, copy
   * current to previous. Then draw at previous + (current - previous) * alpha.
   */
  advance(frameTime: number): number {
    this.accumulator += Math.min(frameTime, this.longestFrame);
    const steps = Math.floor(this.accumulator / this.step);
    this.accumulator -= steps * this.step;
    this.alpha = this.accumulator / this.step;
    return steps;
  }
}
