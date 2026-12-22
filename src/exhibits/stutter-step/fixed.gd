# Fixed-rate physics that still looks smooth at any frame rate.
# For physics bodies, switch on physics interpolation in the project settings.
# This is for your own simulation.
var step := 1.0 / 50.0
var longest_frame := 0.25
var alpha := 0.0 # how far the picture is between the last two states, 0 to 1
var accumulator := 0.0

# Returns how many physics steps to run this frame. Before each one, copy
# current to previous. Then draw at lerp(previous, current, alpha).
func advance(frame_time: float) -> int:
	accumulator += min(frame_time, longest_frame)
	var steps := int(floor(accumulator / step))
	accumulator -= steps * step
	alpha = accumulator / step
	return steps
