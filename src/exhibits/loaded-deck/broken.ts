// Swap every card with a random card from the whole deck. Looks fair.
export function shuffle<T>(items: T[], random: () => number = Math.random): void {
  for (let i = 0; i < items.length; i++) {
    const j = Math.floor(random() * items.length);
    [items[i], items[j]] = [items[j], items[i]];
  }
}
