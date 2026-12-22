/** Physics runs at a fixed rate. The picture shows whatever physics did last. */
export class FixedStep {
  private accumulator = 0;

  constructor(readonly step = 1 / 50) {}

  /** Returns how many physics steps to run. Afterwards: draw(current). */
  advance(frameTime: number): number {
    this.accumulator += frameTime;
    let steps = 0;
    while (this.accumulator >= this.step) {
      steps++;
      this.accumulator -= this.step;
    }
    return steps; // the time left over never reaches the picture
  }
}
