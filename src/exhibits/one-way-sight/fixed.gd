# Can (ax, ay) and (bx, by) see each other? The answer is the same both ways.
# walls is an array of rows: walls[y][x].
static func can_see(walls: Array, ax: int, ay: int, bx: int, by: int) -> bool:
	# Always walk the line from the same end, whoever is asking.
	if ay > by or (ay == by and ax > bx):
		return can_see(walls, bx, by, ax, ay)

	var dx: int = abs(bx - ax)
	var dy: int = -abs(by - ay)
	var sx := 1 if ax < bx else -1
	var sy := 1 if ay < by else -1
	var error := dx + dy
	var x := ax
	var y := ay
	while x != bx or y != by:
		if (x != ax or y != ay) and walls[y][x]:
			return false
		var e2 := 2 * error
		if e2 >= dy:
			error += dy
			x += sx
		if e2 <= dx:
			error += dx
			y += sy
	return true
