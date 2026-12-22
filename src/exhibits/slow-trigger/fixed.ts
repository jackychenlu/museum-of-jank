/** Fires at the rate you asked for, at any frame rate. */
export class Trigger {
  private cooldown = 0;

  constructor(private readonly interval: number) {}

  /** Call once per frame. Returns how many shots to fire, which can be more than one. */
  update(held: boolean, dt: number): number {
    if (this.cooldown > 0) this.cooldown -= dt;
    if (!held) {
      this.cooldown = Math.max(0, this.cooldown); // no saving up shots while idle
      return 0;
    }
    let shots = 0;
    while (this.cooldown <= 0) {
      shots++;
      this.cooldown += this.interval; // keeps the leftover, so lateness never adds up
    }
    return shots;
  }
}
