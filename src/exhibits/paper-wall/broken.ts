export interface Box { left: number; top: number; right: number; bottom: number }

// Move first, then ask: "am I inside the wall now?"
export function hitsWall(x: number, y: number, wall: Box): boolean {
  return x >= wall.left && x <= wall.right && y >= wall.top && y <= wall.bottom;
}
