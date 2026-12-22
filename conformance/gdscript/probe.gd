extends SceneTree
# The GDScript half of the comparison. See ../probe.ts.
# The snippets are copied next to this file by the test, as res://fixes/<exhibit>.gd

const MAP = [".....#..", "..#.#...", ".#......", "....##..", ".#...#.."]

# Hands out picks from a list instead of random numbers.
class Scripted:
	var picks = [3, 0, 5, 2, 1, 1, 0]
	var n = 0
	func randi_range(_from, _to):
		n += 1
		return picks[n - 1]

func fix(id):
	return load("res://fixes/" + id + ".gd")

func show(id, values):
	var line = id
	for v in values:
		line += " %.6f" % float(v)
	print(line)

func _init():
	var walls = []
	for row in MAP:
		var cells = []
		for i in row.length():
			cells.append(row.substr(i, 1) == "#")
		walls.append(cells)

	var out = []
	var cam = 0.0
	for dt in [0.016, 0.033, 0.1, 0.007, 0.25]:
		cam = fix("lazy-camera").follow(cam, 100.0, 6.32, dt)
		out.append(cam)
	show("lazy-camera", out)

	out = []
	var coyote = fix("coyote-time").new()
	for i in 60:
		var on_floor = i < 10 or (i >= 25 and i < 30) or i >= 45
		out.append(coyote.update(on_floor, i in [13, 15, 36, 37, 50, 51], 1.0 / 60.0))
	show("coyote-time", out)

	out = []
	var buffer = fix("early-jump").new()
	for i in 60:
		var on_floor = i < 5 or (i >= 20 and i < 24) or i >= 40
		out.append(buffer.update(on_floor, i in [2, 15, 30, 50], 1.0 / 60.0))
	show("early-jump", out)

	out = []
	var wall = Rect2(10, 0, 2, 20)
	for p in [[0, 5, 40, 5], [40, 5, 0, 5], [0, 5, 9, 5], [0, 30, 40, 30], [0, 0, 40, 40], [11, 5, 11, 9], [11, -10, 11, 30], [0, 25, 40, -15]]:
		out.append(fix("paper-wall").sweep(Vector2(p[0], p[1]), Vector2(p[2], p[3]), wall))
	show("paper-wall", out)

	out = []
	var clock = fix("stutter-step").new()
	clock.step = 0.02
	for t in [0.016, 0.017, 0.033, 0.005, 1.0, 0.011]:
		out.append(clock.advance(t))
		out.append(clock.alpha)
	show("stutter-step", out)

	var deck = [0, 1, 2, 3, 4, 5, 6, 7]
	fix("loaded-deck").shuffle(deck, Scripted.new())
	show("loaded-deck", deck)

	var steps = []
	var sight = []
	for y in 5:
		for x in 8:
			for dy in [-1, 0, 1]:
				for dx in [-1, 0, 1]:
					steps.append(fix("corner-squeeze").can_step(walls, x, y, dx, dy))
			for b in [[0, 0], [3, 2], [7, 4], [6, 1]]:
				sight.append(fix("one-way-sight").can_see(walls, x, y, b[0], b[1]))
	show("corner-squeeze", steps)
	show("one-way-sight", sight)

	out = []
	var trigger = fix("slow-trigger").new()
	for i in 60:
		out.append(trigger.update(i < 25 or i > 40, 0.21 if i % 7 == 0 else 0.031))
	show("slow-trigger", out)

	out = []
	var stop = fix("frozen-forever").new()
	for i in 60:
		if i in [5, 9, 30]:
			stop.hit(0.21 if i == 9 else 0.11)
		out.append(stop.update(0.016))
	show("frozen-forever", out)
	quit()
