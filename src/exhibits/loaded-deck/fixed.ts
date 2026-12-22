/** Fisher-Yates: every order of the deck is equally likely. */
export function shuffle<T>(items: T[], random: () => number = Math.random): void {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1)); // only cards that have no final place yet
    [items[i], items[j]] = [items[j], items[i]];
  }
}
