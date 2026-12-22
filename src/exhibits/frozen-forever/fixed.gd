# Freezes the game for a moment on a hit. Overlapping hits are safe.
# Feed it real time. With Engine.time_scale at 0, delta is 0 too, so measure
# with Time.get_ticks_usec(), or scale only the nodes that should freeze.
var left := 0.0

# The longest freeze wins. They do not add up.
func hit(seconds: float) -> void:
	left = max(left, seconds)

# Call once per frame. Multiply game time by the result.
func update(real_dt: float) -> float:
	if left <= 0.0:
		return 1.0
	left -= real_dt
	return 0.0
