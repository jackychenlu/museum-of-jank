# May the path go from (x, y) to its neighbour (x + dx, y + dy)?
# walls is an array of rows: walls[y][x]. Off the map counts as wall.
# With AStarGrid2D, set diagonal_mode to DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES instead.
static func can_step(walls: Array, x: int, y: int, dx: int, dy: int) -> bool:
	if not is_open(walls, x + dx, y + dy):
		return false
	if dx == 0 or dy == 0:
		return true
	# a body needs both sides of the corner free
	return is_open(walls, x + dx, y) and is_open(walls, x, y + dy)

static func is_open(walls: Array, x: int, y: int) -> bool:
	return y >= 0 and y < walls.size() and x >= 0 and x < walls[y].size() and not walls[y][x]
