/**
 * Move the camera towards its target at the same pace on every machine.
 * `sharpness` is per second. 6.32 feels like "lerp by 0.1 at 60 fps".
 */
export function follow(camera: number, target: number, sharpness: number, dt: number): number {
  return target + (camera - target) * Math.exp(-sharpness * dt);
}
