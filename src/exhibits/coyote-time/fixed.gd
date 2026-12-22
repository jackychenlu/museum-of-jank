# Lets the player jump for a moment after walking off a ledge.
# In _physics_process(delta), before move_and_slide():
#   if coyote.update(is_on_floor(), Input.is_action_just_pressed("jump"), delta):
#       velocity.y = JUMP_VELOCITY
var grace := 0.1
var grace_left := 0.0

# True means: start the jump now.
func update(on_floor: bool, jump_pressed: bool, dt: float) -> bool:
	grace_left = grace if on_floor else max(0.0, grace_left - dt)
	if not jump_pressed or grace_left <= 0.0:
		return false
	grace_left = 0.0 # spend it, or one ledge gives two jumps
	return true
