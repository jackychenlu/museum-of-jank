// May the path go from (x, y) to its neighbour (x + dx, y + dy)?
export function canStep(walls: boolean[][], x: number, y: number, dx: number, dy: number): boolean {
  return walls[y + dy]?.[x + dx] === false; // only looks at the square it lands on
}
