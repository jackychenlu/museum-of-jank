# Fisher-Yates: every order of the deck is equally likely.
# Array.shuffle() is fine too. Use this one when you need your own seed:
# pass a RandomNumberGenerator and set its seed.
static func shuffle(items: Array, rng) -> void:
	for i in range(items.size() - 1, 0, -1):
		var j: int = rng.randi_range(0, i) # only cards that have no final place yet
		var card = items[i]
		items[i] = items[j]
		items[j] = card
