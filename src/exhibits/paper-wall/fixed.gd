# Checks the whole path of this step, not only where it ends.
# Returns how far along the path the hit is (0 to 1), or -1 for a miss.
# For a round bullet, grow the box by its radius first.
# For physics bodies, a RayCast2D or move_and_collide() does this for you.
static func sweep(from: Vector2, to: Vector2, wall: Rect2) -> float:
	var enter := 0.0
	var leave := 1.0
	var move := to - from
	for axis in 2:
		var low: float = wall.position[axis] - from[axis]
		var high: float = low + wall.size[axis]
		if move[axis] == 0.0:
			if low > 0.0 or high < 0.0:
				return -1.0 # parallel and outside
			continue
		var a: float = low / move[axis]
		var b: float = high / move[axis]
		enter = max(enter, min(a, b))
		leave = min(leave, max(a, b))
	return enter if enter <= leave else -1.0
