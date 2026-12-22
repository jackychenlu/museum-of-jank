# Fires at the rate you asked for, at any frame rate.
# In _process(delta):
#   for i in trigger.update(Input.is_action_pressed("fire"), delta): shoot()
var interval := 0.075
var cooldown := 0.0

# Returns how many shots to fire, which can be more than one.
func update(held: bool, dt: float) -> int:
	if cooldown > 0.0:
		cooldown -= dt
	if not held:
		cooldown = max(0.0, cooldown) # no saving up shots while idle
		return 0
	var shots := 0
	while cooldown <= 0.0:
		shots += 1
		cooldown += interval # keeps the leftover, so lateness never adds up
	return shots
