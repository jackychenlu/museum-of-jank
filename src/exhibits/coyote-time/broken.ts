// Runs once per physics step.
export function shouldJump(onFloor: boolean, jumpPressed: boolean): boolean {
  return jumpPressed && onFloor; // one step past the ledge and the press is lost
}
