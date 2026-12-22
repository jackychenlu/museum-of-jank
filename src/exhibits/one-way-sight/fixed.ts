/** Can (ax, ay) and (bx, by) see each other? The answer is the same both ways. */
export function canSee(walls: boolean[][], ax: number, ay: number, bx: number, by: number): boolean {
  // Always walk the line from the same end, whoever is asking.
  if (ay > by || (ay === by && ax > bx)) [ax, ay, bx, by] = [bx, by, ax, ay];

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
  return true;
}
