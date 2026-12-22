using System;
using System.Collections.Generic;

public static class Deck
{
    /// Fisher-Yates: every order of the deck is equally likely.
    /// Pass one Random and keep it. In Unity, UnityEngine.Random.Range(0, i + 1) works too.
    public static void Shuffle<T>(IList<T> items, Random random)
    {
        for (int i = items.Count - 1; i > 0; i--)
        {
            int j = random.Next(i + 1); // only cards that have no final place yet
            (items[i], items[j]) = (items[j], items[i]);
        }
    }
}
