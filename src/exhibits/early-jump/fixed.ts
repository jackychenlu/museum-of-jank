/** Remembers a jump press for a moment, so pressing just before landing still counts. */
export class JumpBuffer {
  private left = 0;

  constructor(private readonly window = 0.12) {}

  /** Call once per physics step. True means: start the jump now. */
  update(canJump: boolean, jumpPressed: boolean, dt: number): boolean {
    this.left = jumpPressed ? this.window : Math.max(0, this.left - dt);
    if (!canJump || this.left <= 0) return false;
    this.left = 0; // one press, one jump
    return true;
  }
}
