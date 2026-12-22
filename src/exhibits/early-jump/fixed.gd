# Remembers a jump press for a moment, so pressing just before landing still counts.
# In _physics_process(delta):
#   if buffer.update(is_on_floor(), Input.is_action_just_pressed("jump"), delta):
#       velocity.y = JUMP_VELOCITY
var window := 0.12
var left := 0.0

# True means: start the jump now.
func update(can_jump: bool, jump_pressed: bool, dt: float) -> bool:
	left = window if jump_pressed else max(0.0, left - dt)
	if not can_jump or left <= 0.0:
		return false
	left = 0.0 # one press, one jump
	return true
