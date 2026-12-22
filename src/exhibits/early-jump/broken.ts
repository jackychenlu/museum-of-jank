// Runs once per physics step.
export function shouldJump(onFloor: boolean, jumpPressed: boolean): boolean {
  return jumpPressed && onFloor; // pressed just before landing? forgotten
}
