/** Can someone at (ax, ay) see (bx, by)? Walks a grid line from the viewer. */
export function canSee(walls: boolean[][], ax: number, ay: number, bx: number, by: number): boolean {
  const dx = Math.abs(bx - ax);
  const dy = -Math.abs(by - ay);
  const sx = ax < bx ? 1 : -1;
  const sy = ay < by ? 1 : -1;
  let error = dx + dy;
  let x = ax;
  let y = ay;
  while (x !== bx || y !== by) {
    if ((x !== ax || y !== ay) && walls[y][x]) return false;
    const e2 = 2 * error;
    if (e2 >= dy) { error += dy; x += sx; }
    if (e2 <= dx) { error += dx; y += sy; }
  }
  return true; // the line back from b to a may cross other tiles
}
