export class Trigger {
  private cooldown = 0;

  constructor(private readonly interval: number) {}

  /** Call once per frame. Returns how many shots to fire. */
  update(held: boolean, dt: number): number {
    this.cooldown -= dt;
    if (!held || this.cooldown > 0) return 0;
    this.cooldown = this.interval; // forgets how late this shot already is
    return 1;
  }
}
