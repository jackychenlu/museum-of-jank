// Runs once per rendered frame.
export function follow(camera: number, target: number): number {
  return camera + (target - camera) * 0.1; // 10% closer, every frame
}
