# Move the camera towards its target at the same pace on every machine.
# sharpness is per second. 6.32 feels like "lerp by 0.1 at 60 fps".
# In _process(delta): position.x = follow(position.x, player.position.x, 6.32, delta)
static func follow(camera: float, target: float, sharpness: float, dt: float) -> float:
	return target + (camera - target) * exp(-sharpness * dt)
