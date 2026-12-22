using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

// The C# half of the comparison. See ../probe.ts.
internal static class Probe
{
    private static readonly string[] Map = { ".....#..", "..#.#...", ".#......", "....##..", ".#...#.." };

    // Hands out picks from a list instead of random numbers.
    private sealed class Scripted : Random
    {
        private readonly int[] picks = { 3, 0, 5, 2, 1, 1, 0 };
        private int n;
        public override int Next(int maxValue) => picks[n++];
    }

    private static void Print(string name, IEnumerable<double> values) =>
        Console.WriteLine(name + " " + string.Join(" ", values.Select(v => v.ToString("0.000000", CultureInfo.InvariantCulture))));

    private static double Bit(bool b) => b ? 1 : 0;

    private static void Main()
    {
        var walls = new bool[5, 8];
        for (int y = 0; y < 5; y++) for (int x = 0; x < 8; x++) walls[y, x] = Map[y][x] == '#';
        var frames = Enumerable.Range(0, 60).ToArray();

        float cam = 0;
        Print("lazy-camera", new[] { 0.016f, 0.033f, 0.1f, 0.007f, 0.25f }.Select(dt => (double)(cam = CameraFollow.Follow(cam, 100, 6.32f, dt))).ToArray());

        var coyote = new CoyoteJump(0.1f);
        Print("coyote-time", frames.Select(i => Bit(coyote.Update(i < 10 || (i >= 25 && i < 30) || i >= 45, new[] { 13, 15, 36, 37, 50, 51 }.Contains(i), 1f / 60f))).ToArray());

        var buffer = new JumpBuffer(0.12f);
        Print("early-jump", frames.Select(i => Bit(buffer.Update(i < 5 || (i >= 20 && i < 24) || i >= 40, new[] { 2, 15, 30, 50 }.Contains(i), 1f / 60f))).ToArray());

        var paths = new[] { new[] { 0f, 5, 40, 5 }, new[] { 40f, 5, 0, 5 }, new[] { 0f, 5, 9, 5 }, new[] { 0f, 30, 40, 30 }, new[] { 0f, 0, 40, 40 }, new[] { 11f, 5, 11, 9 }, new[] { 11f, -10, 11, 30 }, new[] { 0f, 25, 40, -15 } };
        Print("paper-wall", paths.Select(p => (double)Sweep.Hit(p[0], p[1], p[2], p[3], 10, 0, 12, 20)).ToArray());

        var clock = new FixedStep(0.02, 0.25);
        Print("stutter-step", new[] { 0.016, 0.017, 0.033, 0.005, 1, 0.011 }.SelectMany(t => new[] { clock.Advance(t), clock.Alpha }).ToArray());

        var deck = new List<int> { 0, 1, 2, 3, 4, 5, 6, 7 };
        Deck.Shuffle(deck, new Scripted());
        Print("loaded-deck", deck.Select(d => (double)d));

        var steps = new List<double>();
        var sight = new List<double>();
        for (int y = 0; y < 5; y++) for (int x = 0; x < 8; x++)
        {
            for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) steps.Add(Bit(GridStep.CanStep(walls, x, y, dx, dy)));
            foreach (var b in new[] { (0, 0), (3, 2), (7, 4), (6, 1) }) sight.Add(Bit(LineOfSight.CanSee(walls, x, y, b.Item1, b.Item2)));
        }
        Print("corner-squeeze", steps);
        Print("one-way-sight", sight);

        var trigger = new Trigger(0.075f);
        Print("slow-trigger", frames.Select(i => (double)trigger.Update(i < 25 || i > 40, i % 7 == 0 ? 0.21f : 0.031f)).ToArray());

        var stop = new HitStop();
        Print("frozen-forever", frames.Select(i =>
        {
            if (i == 5 || i == 9 || i == 30) stop.Hit(i == 9 ? 0.21f : 0.11f);
            return (double)stop.Update(0.016f);
        }).ToArray());
    }
}
