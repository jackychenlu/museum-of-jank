/** Lets the player jump for a moment after walking off a ledge. */
export class CoyoteJump {
  private graceLeft = 0;

  constructor(private readonly grace = 0.1) {}

  /** Call once per physics step, before you move. True means: start the jump now. */
  update(onFloor: boolean, jumpPressed: boolean, dt: number): boolean {
    this.graceLeft = onFloor ? this.grace : Math.max(0, this.graceLeft - dt);
    if (!jumpPressed || this.graceLeft <= 0) return false;
    this.graceLeft = 0; // spend it, or one ledge gives two jumps
    return true;
  }
}
