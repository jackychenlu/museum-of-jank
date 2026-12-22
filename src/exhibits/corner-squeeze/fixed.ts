/** May the path go from (x, y) to its neighbour (x + dx, y + dy)? Off the map counts as wall. */
export function canStep(walls: boolean[][], x: number, y: number, dx: number, dy: number): boolean {
  const open = (cx: number, cy: number) => walls[cy]?.[cx] === false;
  if (!open(x + dx, y + dy)) return false;
  if (dx === 0 || dy === 0) return true;
  return open(x + dx, y) && open(x, y + dy); // a body needs both sides of the corner free
}
