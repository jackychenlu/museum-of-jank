using System;

/// Fixed-rate physics that still looks smooth at any frame rate.
/// Unity: for a Rigidbody, set Interpolate instead. This is for your own simulation.
public class FixedStep
{
    /// How far the picture is between the last two physics states, 0 to 1.
    public double Alpha { get; private set; }
    public readonly double Step;
    private readonly double longestFrame;
    private double accumulator;

    public FixedStep(double step = 1.0 / 50.0, double longestFrame = 0.25)
    {
        Step = step;
        this.longestFrame = longestFrame;
    }

    /// Returns how many physics steps to run this frame. Before each one, copy
    /// current to previous. Then draw at previous + (current - previous) * Alpha.
    public int Advance(double frameTime)
    {
        accumulator += Math.Min(frameTime, longestFrame);
        int steps = (int)Math.Floor(accumulator / Step);
        accumulator -= steps * Step;
        Alpha = accumulator / Step;
        return steps;
    }
}
