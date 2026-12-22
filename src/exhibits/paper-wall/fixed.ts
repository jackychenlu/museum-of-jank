export interface Box { left: number; top: number; right: number; bottom: number }

/**
 * Checks the whole path of this step, not only where it ends.
 * Returns how far along the path the hit is (0 to 1), or -1 for a miss.
 * For a round bullet, grow the box by its radius first.
 */
export function sweep(x0: number, y0: number, x1: number, y1: number, wall: Box): number {
  let enter = 0;
  let exit = 1;
  const axes = [
    [x0, x1 - x0, wall.left, wall.right],
    [y0, y1 - y0, wall.top, wall.bottom],
  ];
  for (const [start, move, min, max] of axes) {
    if (move === 0) {
      if (start < min || start > max) return -1; // parallel and outside
      continue;
    }
    const a = (min - start) / move;
    const b = (max - start) / move;
    enter = Math.max(enter, Math.min(a, b));
    exit = Math.min(exit, Math.max(a, b));
  }
  return enter <= exit ? enter : -1;
}
